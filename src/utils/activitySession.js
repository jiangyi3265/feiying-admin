// Only real interaction on a visible page keeps the existing session alive.
// An idle/background tab must not become an unconditional token-refresh loop.
export function startActivitySession({
  target = document,
  getToken,
  keepAlive,
  now = Date.now,
  schedule = setInterval,
  cancel = clearInterval,
  interval = 60_000,
  recentWindow = 120_000
}) {
  let stopped = false
  let token = getToken()
  let blockedToken
  let inFlight = false
  let pendingActivity = false
  let lastActivity = 0
  let lastAttempt = now()

  async function renew() {
    const current = getToken()
    if (current !== token) {
      token = current
      blockedToken = undefined
    }
    const time = now()
    if (stopped || target.hidden || !current || current === blockedToken || inFlight || !pendingActivity
      || time - lastActivity > recentWindow || time - lastAttempt < interval) return
    lastAttempt = time
    pendingActivity = false
    inFlight = true
    try {
      await keepAlive(current)
    } catch (error) {
      if (error?.code === 401 || error?.response?.status === 401) {
        // Expired, signed out or revoked sessions can only be restored by login.
        if (getToken() === current) blockedToken = current
      } else {
        // Retry transient failures at the normal rate while interaction is recent.
        pendingActivity = true
      }
    } finally {
      inFlight = false
    }
  }

  function activity(event) {
    if (!event.isTrusted || target.hidden || stopped) return
    lastActivity = now()
    pendingActivity = true
    void renew()
  }
  const events = ['input', 'keydown', 'pointerdown', 'touchstart', 'scroll']
  const options = { capture: true, passive: true }
  events.forEach(name => target.addEventListener(name, activity, options))
  const timer = schedule(() => { void renew() }, interval)
  return () => {
    stopped = true
    cancel(timer)
    events.forEach(name => target.removeEventListener(name, activity, options))
  }
}
