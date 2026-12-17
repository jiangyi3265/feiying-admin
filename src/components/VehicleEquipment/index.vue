<template>
  <div class="vehicle-equipment-editor">
    <p class="equipment-help">5 项装备需逐项选择，没有请选择“无”；其余配置可多选。</p>
    <div v-for="group in requiredEquipment" :key="group.key" class="equipment-row">
      <div class="equipment-label">{{ group.label }} <span aria-label="必填">*</span></div>
      <el-radio-group :model-value="answer(group)" :disabled="disabled" @update:model-value="value => updateAnswer(group, value)">
        <el-radio v-for="option in group.options" :key="option.value" :value="option.value">{{ option.label }}</el-radio>
      </el-radio-group>
    </div>
    <div v-for="group in optionalEquipment" :key="group.key" class="equipment-row">
      <div class="equipment-label">{{ group.label }} <small>可多选</small></div>
      <el-checkbox-group :model-value="values" :disabled="disabled" @update:model-value="value => emit('update:modelValue', value)">
        <el-checkbox v-for="option in group.options" :key="option.value" :value="option.value">{{ option.label }}</el-checkbox>
      </el-checkbox-group>
    </div>
    <p v-if="legacy.length" class="equipment-help">原有配置保留：{{ legacy.join('、') }}。请补齐未选择的新项目。</p>
  </div>
</template>
<script setup>
import { computed } from 'vue'
import { equipmentGroups, requiredEquipment, optionalEquipment, normalizeEquipment } from '@/utils/vehicleEquipment'
const props = defineProps({ modelValue: { type: Array, default: () => [] }, disabled: Boolean })
const emit = defineEmits(['update:modelValue'])
const values = computed(() => normalizeEquipment(props.modelValue))
const known = equipmentGroups.flatMap(group => group.options.map(option => option.value))
const legacy = computed(() => values.value.filter(value => !known.includes(value)))
const answer = group => group.options.find(option => values.value.includes(option.value))?.value || ''
function updateAnswer(group, value) {
  const next = values.value.filter(item => !item.startsWith(group.label + '：') && !(group.key === 'winch' && item === '绞盘'))
  emit('update:modelValue', [...next, value])
}
</script>
<style scoped>
.vehicle-equipment-editor { width: 100%; }
.equipment-help { margin: 0 0 12px; color: #606b74; font-size: 13px; line-height: 1.6; }
.equipment-row { padding: 10px 0; border-bottom: 1px solid #e6e0d7; }
.equipment-label { color: #303b44; font-weight: 600; }
.equipment-label span { color: #c34220; }
.equipment-label small { margin-left: 8px; color: #69747d; font-weight: 400; }
.equipment-row :deep(.el-radio), .equipment-row :deep(.el-checkbox) { min-height: 40px; margin-right: 20px; white-space: normal; }
</style>
