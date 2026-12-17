<template>
  <div class="app-container">
    <section class="activity-draft-box" aria-label="服务器草稿箱" v-loading="serverDraftsLoading">
      <h2>服务器草稿箱（{{ serverDrafts.length }}）</h2>
      <p>点击“继续编辑”打开草稿，完成后可在编辑窗口发布。</p>
      <el-alert v-if="serverDraftsError" :title="serverDraftsError" type="error" :closable="false" />
      <el-button v-if="serverDraftsError" link @click="refreshServerDrafts">重新加载草稿箱</el-button>
      <el-alert v-for="draft in serverDrafts" :key="draft.id" class="activity-draft-notice" type="info" :closable="false">
        <template #title>{{ draft.title || '未命名活动' }} · 未发布</template>
        <div>{{ draft.activityId ? '已有活动的修改草稿' : '新活动草稿' }} · {{ parseTime(draft.updatedAt) }}</div>
        <el-button link type="primary" @click="openCloudDraft(draft)">继续编辑</el-button>
        <el-button link type="danger" @click="deleteCloudDraft(draft)">删除草稿</el-button>
      </el-alert>
    </section>
    <section v-if="availableDrafts.length" class="activity-draft-box" aria-label="活动草稿箱">
      <h2>本机未上传备份（{{ availableDrafts.length }}）</h2>
      <p>这些修改尚未确认保存到服务器。恢复后请点击“保存草稿”。</p>
      <el-alert v-for="draft in availableDrafts" :key="draft.id" class="activity-draft-notice" type="warning" :closable="false" show-icon>
        <template #title>{{ draft.title || '未命名活动' }}</template>
        <div>{{ draft.activityId ? '活动修改草稿' : '新活动草稿' }} · {{ parseTime(draft.updatedAt) }}</div>
        <el-button link type="primary" @click="openSavedDraft(draft)">继续编辑</el-button>
        <el-button link type="danger" @click="discardSavedDraft(draft)">删除草稿</el-button>
      </el-alert>
    </section>
    <el-form :model="queryParams" ref="queryRef" :inline="true" v-show="showSearch">
      <el-form-item label="活动名称" prop="title">
        <el-input v-model="queryParams.title" placeholder="请输入活动名称" clearable style="width: 200px" @keyup.enter="handleQuery" />
      </el-form-item>
      <el-form-item label="集合地点" prop="gatherPlace">
        <el-input v-model="queryParams.gatherPlace" placeholder="请输入集合地点" clearable style="width: 200px" @keyup.enter="handleQuery" />
      </el-form-item>
      <el-form-item label="活动分类" prop="category">
        <el-select v-model="queryParams.category" placeholder="请选择活动分类" clearable style="width: 200px">
          <el-option v-for="dict in fy_activity_category" :key="dict.value" :label="dict.label" :value="dict.value" />
        </el-select>
      </el-form-item>
      <el-form-item label="招募状态" prop="recruitStatus">
        <el-select v-model="queryParams.recruitStatus" placeholder="请选择招募状态" clearable style="width: 200px">
          <el-option v-for="dict in fy_recruit_status" :key="dict.value" :label="dict.label" :value="dict.value" />
        </el-select>
      </el-form-item>
      <el-form-item label="上架状态" prop="status">
        <el-select v-model="queryParams.status" placeholder="请选择上架状态" clearable style="width: 200px">
          <el-option v-for="dict in fy_shelf_status" :key="dict.value" :label="dict.label" :value="dict.value" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="Search" @click="handleQuery">搜索</el-button>
        <el-button icon="Refresh" @click="resetQuery">重置</el-button>
      </el-form-item>
    </el-form>

    <el-row :gutter="10" class="mb8">
      <el-col :span="1.5">
        <el-button type="primary" plain icon="Plus" @click="handleAdd" v-hasPermi="['feiying:activity:add']">新增</el-button>
      </el-col>
      <el-col :span="1.5" class="m-hide">
        <el-button type="success" plain icon="Edit" :disabled="single" @click="handleUpdate" v-hasPermi="['feiying:activity:edit']">修改</el-button>
      </el-col>
      <el-col :span="1.5" class="m-hide">
        <el-button type="danger" plain icon="Delete" :disabled="multiple" @click="handleDelete" v-hasPermi="['feiying:activity:remove']">删除</el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button type="warning" plain icon="Download" @click="handleExport" v-hasPermi="['feiying:activity:export']">导出</el-button>
      </el-col>
      <right-toolbar v-model:showSearch="showSearch" @queryTable="getList"></right-toolbar>
    </el-row>

    <FootprintEditor v-if="footprintActivity" :key="footprintActivity.activityId" :activity="footprintActivity" @close="footprintActivity = null" />
    <el-table v-mobile-cards v-loading="loading" :data="activityList" @selection-change="handleSelectionChange">
      <el-table-column type="selection" width="55" align="center" />
      <el-table-column class-name="m-hide" label="活动ID" align="center" prop="activityId" width="80" />
      <el-table-column class-name="m-thumb" label="封面" width="110"><template #default="{row}"><MediaThumb :model-value="row.image" :width="80" :height="60"/></template></el-table-column>
      <el-table-column class-name="m-title" label="活动名称" align="center" prop="title" min-width="150" show-overflow-tooltip />
      <el-table-column label="分类" align="center" prop="category" width="100">
        <template #default="scope">
          <dict-tag :options="fy_activity_category" :value="scope.row.category" />
        </template>
      </el-table-column>
      <el-table-column label="团期" align="center" prop="dateText" width="130" />
      <el-table-column label="行程天数" align="center" prop="durationText" width="100" />
      <el-table-column label="集合地点" align="center" prop="gatherPlace" width="120" show-overflow-tooltip />
      <el-table-column label="结束地点" align="center" prop="endPlace" width="120" show-overflow-tooltip />
      <el-table-column label="价格" align="center" prop="price" width="90" />
      <el-table-column label="名额" align="center" width="100">
        <template #default="scope">
          <span>{{ scope.row.joined }} / {{ scope.row.capacity }}</span>
        </template>
      </el-table-column>
      <el-table-column class-name="m-status" label="招募状态" align="center" prop="recruitStatus" width="100">
        <template #default="scope">
          <dict-tag :options="fy_recruit_status" :value="scope.row.recruitStatus" />
        </template>
      </el-table-column>
      <el-table-column label="首页推荐" align="center" prop="isFeatured" width="90">
        <template #default="scope">
          <dict-tag :options="fy_yes_no" :value="scope.row.isFeatured" />
        </template>
      </el-table-column>
      <el-table-column label="上架" align="center" prop="status" width="80">
        <template #default="scope">
          <dict-tag :options="fy_shelf_status" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column label="操作" width="310" align="center" class-name="small-padding fixed-width">
        <template #default="scope">
          <el-button link type="primary" icon="Edit" @click="handleUpdate(scope.row)" v-hasPermi="['feiying:activity:edit']">修改</el-button>
          <el-button link type="primary" icon="Guide" @click="openItinerary(scope.row)" v-hasPermi="['feiying:activity:edit']">行程</el-button>
          <el-button link type="primary" icon="CircleCheck" @click="openNotices(scope.row)" v-hasPermi="['feiying:activity:edit']">须知</el-button>
          <el-button link type="primary" @click="footprintActivity = scope.row" v-hasPermi="['feiying:activity:edit']">足迹</el-button>
          <el-button v-if="scope.row.status === '0'" link type="warning" @click="handleUnpublish(scope.row)" v-hasPermi="['feiying:activity:edit']">下架</el-button>
          <el-button link type="primary" icon="Delete" @click="handleDelete(scope.row)" v-hasPermi="['feiying:activity:remove']">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <pagination
      v-show="total > 0"
      :total="total"
      v-model:page="queryParams.pageNum"
      v-model:limit="queryParams.pageSize"
      @pagination="getList"
    />

    <!-- 添加或修改活动对话框 -->
    <el-dialog :title="contentMode ? '编辑活动图文' : title" v-model="open" :before-close="closeActivityDialog" :close-on-click-modal="false" :close-on-press-escape="!editorBusy" :show-close="!editorBusy" width="760px" append-to-body>
      <el-alert v-if="pendingDraft" class="activity-draft-notice" title="发现上次未提交的草稿" type="warning" :closable="false" show-icon>
        <p>可恢复本机备份，恢复后请点击“保存草稿”。发布之前，小程序继续展示上次发布的内容。</p>
        <p v-if="draftRecoveryError" role="alert">{{ draftRecoveryError }}</p>
        <el-button type="primary" :loading="restoringDraft" @click="restoreSavedDraft()">恢复草稿</el-button>
        <el-button v-if="draftRecoveryError && pendingDraft.booking" :disabled="restoringDraft" @click="restoreSavedDraft(true)">仅恢复活动内容，保留团期草稿</el-button>
        <el-button :disabled="restoringDraft" @click="discardPendingDraft">放弃草稿</el-button>
      </el-alert>
      <el-radio-group v-if="canPublishContent && !pendingDraft" class="activity-editor-mode" aria-label="编辑范围" :model-value="editorMode" :disabled="editorBusy" @change="changeEditorMode">
        <el-radio-button value="content">活动图文</el-radio-button>
        <el-radio-button value="all">团期与运营</el-radio-button>
      </el-radio-group>
      <el-form v-show="!pendingDraft" ref="activityRef" :model="form" :rules="rules" :disabled="submitting || validating || !!pendingDraft" label-width="110px" @submit.prevent>
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="活动名称" prop="title">
              <el-input v-model="form.title" placeholder="请输入活动名称" />
            </el-form-item>
          </el-col>
          <el-col v-if="!contentMode" :span="12">
            <el-form-item label="活动分类" prop="category">
              <el-select v-model="form.category" placeholder="请选择活动分类" style="width: 100%">
                <el-option v-for="dict in fy_activity_category" :key="dict.value" :label="dict.label" :value="dict.value" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="封面图" prop="image">
              <MediaUpload v-model="form.image" :save-hint="contentMode ? '上传完成后，点下方“发布图文”。' : '上传后请保存草稿；发布后小程序才会更新。'" :disabled="submitting || (mediaUploading && !coverUploading)" @uploading="coverUploading = $event" />
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="详情轮播图" prop="galleryImages">
              <GalleryUpload v-model="form.galleryImages" :disabled="submitting || videoUploading || qrUploading" @uploading="galleryUploading = $event" />
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="活动视频" prop="video">
              <VideoUpload v-model="form.video" :disabled="submitting || galleryUploading || qrUploading" @uploading="videoUploading = $event" />
            </el-form-item>
          </el-col>
          <el-col v-if="!contentMode" :span="12">
            <el-form-item label="团期" prop="dateText">
              <el-input v-model="form.dateText" placeholder="如 9月18日-21日" />
              <el-button v-hasPermi="['feiying:operations:manage']" link type="primary" :disabled="editorBusy || !!pendingDraft" @click="bookingSettingsRef?.openTripPicker()">修改团期、价格和时间</el-button>
            </el-form-item>
          </el-col>
          <el-col v-if="!contentMode" :span="12">
            <el-form-item label="行程天数" prop="durationText">
              <el-input v-model="form.durationText" placeholder="如 4天3夜" />
            </el-form-item>
          </el-col>
          <el-col v-if="!contentMode" :span="24">
            <el-form-item label="团期预告" prop="scheduleText">
              <div style="width: 100%">
                <el-input id="activity-schedule" v-model="form.scheduleText" type="textarea" :rows="4" maxlength="2000" show-word-limit :disabled="submitting" :placeholder="'每行一期，填写含年份的起止日期。例如：\n2026年11月14日–15日\n2026年11月21日–22日'" />
                <div class="article-help">发布后，系统只为尚未安排的日期新增团期。要改已有团期的价格或时间，请点上方“修改团期、价格和时间”。</div>
                <div class="article-help">出发和结束时刻沿用模板，报名截止按模板提前时长计算。前一期截止后，客户页面自动展示最近可报名的一期。首次使用请先配置一期完整团期。</div>
                <el-button type="primary" plain :disabled="submitting || !!pendingDraft || !form.scheduleText?.trim()" @click="bookingSettingsRef?.generateFromSchedule()">从预告批量生成团期</el-button>
                <div class="article-help">每行只填起止日期并写明年份，例如“2026年11月13日–11月15日”。带有说明文字的行仅作预告展示。保存草稿后需点击“发布到小程序”生效，计划全部用完后再补充后续日期。</div>
              </div>
            </el-form-item>
          </el-col>
          <el-col v-if="!contentMode" :span="12">
            <el-form-item label="集合地点" prop="gatherPlace">
              <el-input v-model="form.gatherPlace" placeholder="请输入集合地点，如格尔木" maxlength="50" />
              <el-button link type="primary" :disabled="submitting" @click="bookingSettingsRef?.openLocation()">填写坐标 / 查看教程</el-button>
              <div class="article-help">此处填写地点文字；精确导航请配置当前团期的集合点定位。</div>
              <div v-if="form.activityId && form.location && !form.gatherPlace" class="article-help">原目的地：{{ form.location }}。请核对后填写集合地点。</div>
            </el-form-item>
          </el-col>
          <el-col v-if="!contentMode" :span="12">
            <el-form-item label="结束地点" prop="endPlace">
              <el-input v-model="form.endPlace" placeholder="请输入结束地点，如民丰 / 于田" maxlength="100" />
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="行程速览" prop="routeText">
              <RouteOverviewEditor :key="form.activityId || 'new'" ref="routeOverviewRef" v-model="form.routeText" :disabled="submitting" />
              <details v-if="form.waypoints && !form.routeText?.trim()" class="article-help">
                <summary>查看旧版路线，按天整理到行程速览</summary>
                <p style="white-space: pre-wrap; overflow-wrap: anywhere">{{ form.waypoints }}</p>
                <p>尚未填写速览时，小程序保留这份旧路线；填写并发布速览后，小程序仅展示速览。</p>
              </details>
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <section ref="itinerarySection" aria-label="每日行程草稿" class="draft-detail-section">
              <el-divider content-position="left">每日详细行程</el-divider>
              <p class="article-help">每天分别填写天数标记、标题和图文，小程序按这里的顺序展示。</p>
              <div v-for="(day, index) in itineraryList" :key="day._key" class="draft-detail-card">
                <el-form-item :label="`第 ${index + 1} 天标记`"><el-input v-model="day.dayLabel" :placeholder="`D${index + 1}`" :aria-label="`第${index + 1}天标记`" maxlength="20" :disabled="submitting" /><p class="article-help">填写 D{{ index + 1 }} 等简短天数标记；路线名称请填在下方“当天标题”。</p></el-form-item>
                <el-form-item label="当天标题">
                  <el-input v-model="day.title" type="textarea" :autosize="{ minRows: 1, maxRows: 4 }" :aria-label="`第${index + 1}天标题`" maxlength="100" show-word-limit placeholder="如：青海格尔木集合—酒店接送服务" :disabled="submitting" />
                  <p class="article-help">最多 100 字，只填写当天路线或主题，无需重复填写 D1 / 第一天。详细文字和图片放在下方。</p>
                </el-form-item>
                <el-form-item label="当天图文"><ContentBlocksEditor v-model="day.descriptionBlocks" variant="itinerary" :legacy-text="day.description || ''" :disabled="submitting" @uploading="dayUploads[day._key] = $event" /></el-form-item>
                <div class="draft-day-actions">
                  <el-button link :disabled="editorBusy || index === 0" :aria-label="`上移第${index + 1}天详细行程`" @click="moveItinerary(index, -1)">上移</el-button>
                  <el-button link :disabled="editorBusy || index === itineraryList.length - 1" :aria-label="`下移第${index + 1}天详细行程`" @click="moveItinerary(index, 1)">下移</el-button>
                  <el-button link type="danger" :disabled="editorBusy" @click="removeItinerary(index)">移除当天行程</el-button>
                </div>
              </div>
              <el-button plain type="primary" :disabled="editorBusy" @click="addItineraryRow">新增详细行程</el-button>
            </section>
          </el-col>
          <el-col :span="24"><el-divider content-position="left">获取路书 · 选填</el-divider></el-col>
          <el-col :span="24">
            <el-form-item label="路书链接" prop="officialArticleUrl">
              <div style="width: 100%">
                <el-input v-model="form.officialArticleUrl" placeholder="粘贴已发布的公众号文章链接 https://mp.weixin.qq.com/s/…" maxlength="2048" clearable />
                <div class="article-help">链接或二维码任选一种，也可以同时填写。客户在活动详情点击“获取路书”，即可查看完整推文。</div>
                <div class="article-help">请先关联文章所属公众号与小程序，并在手机体验版测试能否打开。</div>
                <el-link v-if="articlePreviewUrl" :href="articlePreviewUrl" target="_blank" rel="noopener noreferrer" type="primary">预览公众号原文 ↗</el-link>
              </div>
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="路书二维码" prop="guideQrImage">
              <div style="width: 100%">
                <MediaUpload v-model="form.guideQrImage" :save-hint="contentMode ? '上传完成后，点下方“发布图文”。' : '上传后请保存草稿；发布后小程序才会更新。'" :preserve-original="true" image-fit="contain" :disabled="submitting || videoUploading || galleryUploading" @uploading="qrUploading = $event" />
                <div class="article-help">上传路书或推文二维码，客户可查看大图并扫码。</div>
                <div class="article-help">建议上传清晰的正方形二维码，保留四周白边。图片按原图上传，请扫码确认能打开正确推文。</div>
              </div>
            </el-form-item>
          </el-col>
          <template v-if="!contentMode">
          <el-col :span="24"><el-divider content-position="left">报名与展示</el-divider></el-col>
          <el-col :span="24">
            <ActivityBookingSettings v-if="open" :key="bookingEditorKey" ref="bookingSettingsRef" :activity-id="form.activityId" :gather-place="form.gatherPlace" :schedule-text="form.scheduleText" :disabled="submitting || restoringDraft || !!pendingDraft" @uploading="bookingUploading = $event" @draft-change="updateBookingDraft" />
          </el-col>
          <el-col :span="24">
            <el-form-item label="真实评价">
              <span class="form-tip">小程序评分和评价数由已完成行程的客户评价自动计算，累计出行按实际完成报名的人次统计，取消和退款不计入。</span>
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="历史报名" prop="joined">
              <el-input-number v-model="form.joined" controls-position="right" :min="0" disabled />
              <span class="form-tip">原有报名记录自动维护；团期报名请在团期管理查看</span>
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="显示顺序" prop="orderNum">
              <el-input-number v-model="form.orderNum" controls-position="right" :min="0" />
              <span class="form-tip">0＝自动排序；开启首页推荐后，填 1、2、3 可手动优先，数字越小越靠前。手动优先排在自动排序之前。</span>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="招募状态" prop="recruitStatus">
              <el-select v-model="form.recruitStatus" placeholder="请选择招募状态" style="width: 100%">
                <el-option v-for="dict in fy_recruit_status" :key="dict.value" :label="dict.label" :value="dict.value" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="首页推荐" prop="isFeatured">
              <span class="form-tip">首页显示前 6 条，可报名路线优先。同组内推荐路线优先；推荐路线的正数顺序排在 0 前面，0 按近30天报名热度及真实评价自动排序。保存草稿后需发布才生效。</span>
              <el-radio-group v-model="form.isFeatured">
                <el-radio v-for="dict in fy_yes_no" :key="dict.value" :value="dict.value">{{ dict.label }}</el-radio>
              </el-radio-group>
            </el-form-item>
          </el-col>
          </template>
          <el-col :span="24">
            <el-form-item label="活动介绍" prop="intro">
              <ContentBlocksEditor :key="form.activityId || 'new'" v-model="form.introBlocks" :legacy-text="form.intro || ''" :disabled="submitting" @uploading="introUploading = $event" />
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="报名须知">
              <div ref="noticeSection" class="notice-editors">
                <p class="article-help">分别填写车辆要求、后勤保障和费用说明。每项支持文字、图片；未填写的栏目不展示。</p>
                <el-collapse v-model="noticeExpanded">
                  <el-collapse-item v-for="section in noticeSections" :key="section.field" :name="section.field">
                    <template #title><strong>{{ section.title }}</strong><span class="notice-editors__count">{{ form[section.field]?.length ? '已填写 ' + form[section.field].length + ' 段' : '待填写' }}</span></template>
                    <p class="article-help">{{ section.hint }}</p>
                    <ContentBlocksEditor :key="`${form.activityId || 'new'}-${section.field}`" v-model="form[section.field]" :disabled="submitting"
                      @uploading="noticeUploads[section.field] = $event" />
                  </el-collapse-item>
                </el-collapse>
              </div>
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="风险提示" prop="riskNotice">
              <el-input v-model="form.riskNotice" type="textarea" :rows="3" placeholder="用户端风险提示正文" />
            </el-form-item>
          </el-col>
          <el-col v-if="!contentMode" :span="24">
            <el-form-item label="发布状态"><span>当前正在编辑草稿；保存后不会自动发布。</span></el-form-item>
          </el-col>
          <el-col v-if="!contentMode" :span="24">
            <el-form-item label="备注" prop="remark">
              <el-input v-model="form.remark" type="textarea" :rows="2" placeholder="请输入备注" />
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
      <template #footer>
        <div class="dialog-footer activity-save-actions">
          <el-alert v-if="draftStorageError" class="activity-save-error" :title="draftStorageError" type="error" :closable="false" show-icon />
          <el-alert v-if="saveError" class="activity-save-error" :title="saveError" type="error" :closable="false" show-icon />
          <p class="activity-save-hint" role="status">{{ submitting ? '正在提交，请稍候…' : mediaUploading ? '图片或文件正在上传。' : contentMode ? '发布后，这条路线的所有团期共用这份图文。' : serverSavedAt && !hasUnsavedChanges ? '草稿已保存到服务器，尚未发布。' : '保存草稿可保留未填完的内容；发布才会更新小程序。' }}</p>
          <p v-if="draftStored && !contentMode" class="activity-save-hint activity-draft-status" role="status">{{ parseTime(draftSavedAt, '{h}:{i}:{s}') }} 未提交的修改已备份到本机，请点击“保存草稿”上传服务器。</p>
          <el-button v-if="canPublishContent && !contentMode && saveError" :disabled="editorBusy || !!pendingDraft" @click="publishOnlyContent">只发布图文，团期留在草稿</el-button>
          <el-button :disabled="editorBusy || !!pendingDraft" @click="saveDraft">保存草稿</el-button>
          <el-button v-if="form.activityId && serverDraft?.version" :disabled="editorBusy || !!pendingDraft" @click="compareLatest">核对最新活动</el-button>
          <el-button type="primary" :loading="submitting || validating" :disabled="editorBusy || !!pendingDraft" @click="submitForm">{{ contentMode ? '发布图文' : '发布到小程序' }}</el-button>
          <el-button :disabled="editorBusy" @click="cancel">关 闭</el-button>
        </div>
      </template>
    </el-dialog>
    <ActivityDraftReconcile v-model="comparisonOpen" :comparison="comparison" :saving="reconciling" @confirm="reconcileLatest" />

  </div>
</template>

<script setup name="Activity">
import { nextTick, onBeforeUnmount, onMounted, watch } from 'vue'
import { onBeforeRouteLeave } from 'vue-router'
import { ElMessageBox } from 'element-plus'
import useUserStore from '@/store/modules/user'
import { activityDraftFields, applyDraftChanges, draftChanges, listActivityDrafts, removeActivityDraft, writeActivityDraft } from '@/utils/activityDraft'
import { normalizeOfficialArticleUrl } from '@/utils/officialArticle'
import { mergeLogistics, normalizeEditorContent, normalizeItineraryDay } from '@/utils/activityContent'
import VideoUpload from '@/components/VideoUpload/index.vue'
import GalleryUpload from '@/components/GalleryUpload/index.vue'
import ContentBlocksEditor from '@/components/ContentBlocksEditor/index.vue'
import RouteOverviewEditor from '@/components/RouteOverviewEditor/index.vue'
import ActivityBookingSettings from './ActivityBookingSettings.vue'
import ActivityDraftReconcile from './ActivityDraftReconcile.vue'
import { compareServerDraft, reconcileServerDraft } from '@/api/feiying/activity'
const bookingSettingsRef = ref(null)
const bookingUploading = ref(false)
const bookingEditorKey = ref(0)
const routeOverviewRef = ref(null)
const videoUploading = ref(false)
const galleryUploading = ref(false)
const qrUploading = ref(false)
const coverUploading = ref(false)
const introUploading = ref(false)
const noticeUploads = reactive({})
const noticeExpanded = ref([])
const noticeSections = [
  { field: 'vehicleRequirementsBlocks', title: '车辆要求', hint: '填写适用车型、车辆状态和必备装备等参加条件。' },
  { field: 'logisticsServicesBlocks', title: '后勤保障服务', hint: '统一填写本次实际提供的领队服务、救援、餐饮住宿及后勤安排。原“活动保障项目”内容已合并到这里，支持文字和图片。领队人选在团期设置中选择。' },
  { field: 'feeIncludesBlocks', title: '费用包含', hint: '逐项写清活动价格已包含的服务、项目，以及适用范围。' },
  { field: 'feeExcludesBlocks', title: '费用不含', hint: '逐项写清需要自理或另付费的项目，以及可选项目的收费方式。' },
]
const mediaUploading = computed(() => coverUploading.value || bookingUploading.value || videoUploading.value || galleryUploading.value || qrUploading.value || introUploading.value || Object.values(noticeUploads).some(Boolean) || Object.values(dayUploads).some(Boolean))
import FootprintEditor from './FootprintEditor.vue'
const footprintActivity = ref(null)
import {
  listActivity, delActivity, listServerDrafts, getServerDraft, saveServerDraft,
  deleteServerDraft, publishServerDraft, publishDraftContent, getActivityEditor, unpublishActivity
} from '@/api/feiying/activity'

const { proxy } = getCurrentInstance()
const { fy_activity_category, fy_recruit_status, fy_shelf_status, fy_yes_no } = proxy.useDict(
  'fy_activity_category', 'fy_recruit_status', 'fy_shelf_status', 'fy_yes_no'
)

const activityList = ref([])
const open = ref(false)
const loading = ref(true)
const showSearch = ref(true)
const ids = ref([])
const single = ref(true)
const multiple = ref(true)
const total = ref(0)
const title = ref('')

const itineraryList = ref([])
const guaranteeList = ref([])
const comparisonOpen = ref(false), comparison = ref(null), reconciling = ref(false)
const itinerarySection = ref(null), noticeSection = ref(null)
const dayUploads = reactive({})
const serverDrafts = ref([]), serverDraftsLoading = ref(false), serverDraftsError = ref('')
const serverDraft = ref(null), baseRevision = ref(''), activityBaseline = ref({})
const editorMode = ref('content')
const canPublishContent = computed(() => !!form.value.activityId && String(activityBaseline.value.status ?? form.value.status) === '0')
const contentMode = computed(() => canPublishContent.value && editorMode.value === 'content')
const savedSnapshot = ref(''), serverSavedAt = ref(0), openingEditor = ref(false)
let draftListRequest = 0
let originalDays = new Map(), originalLogistics = null, liveEditorContent = null
function withKeys(rows) { return (rows || []).map(row => ({ ...row, _key: crypto.randomUUID() })) }
function loadEditorContent(content, activityId) {
  const normalized = normalizeEditorContent(content)
  form.value = { ...normalized.activity, activityId: activityId || undefined }
  itineraryList.value = withKeys(normalized.itineraries)
  guaranteeList.value = normalized.guarantees
  let recovered = false
  originalDays = new Map(itineraryList.value.map(({ _key, ...row }, index) => {
    let raw = content.itineraries[index]
    const live = liveEditorContent?.itineraries?.[index]
    if (live && !sameDraftContent(raw, live)) {
      // Earlier builds normalized once when opening and again when saving, even for a trip-only edit.
      const opened = normalizeItineraryDay(live, index)
      if (sameDraftContent(raw, opened) || sameDraftContent(raw, normalizeItineraryDay(opened, index))) {
        raw = live
        recovered = true
      }
    }
    return [_key, { row: JSON.parse(JSON.stringify(row)), raw, index }]
  }))
  originalLogistics = {
    blocks: JSON.parse(JSON.stringify(normalized.activity.logisticsServicesBlocks)),
    raw: content.activity.logisticsServicesBlocks, guarantees: content.guarantees || []
  }
  const live = liveEditorContent
  if (live && !originalLogistics.guarantees.length
    && (!sameDraftContent(originalLogistics.raw, live.activity.logisticsServicesBlocks) || live.guarantees?.length)
    && sameDraftContent(originalLogistics.raw, mergeLogistics(live.activity.logisticsServicesBlocks, live.guarantees))) {
    originalLogistics.raw = live.activity.logisticsServicesBlocks
    originalLogistics.guarantees = live.guarantees || []
    recovered = true
  }
  return recovered
}
function serializeDay({ _key, ...row }, index) {
  const original = originalDays.get(_key)
  if (original && sameDraftContent(original.row, {
    ...row, dayLabel: original.row.dayLabel, orderNum: original.row.orderNum
  })) {
    const result = { ...original.raw }
    if (row.dayLabel !== original.row.dayLabel) result.dayLabel = row.dayLabel
    if (index !== original.index) result.orderNum = index + 1
    return result
  }
  return normalizeItineraryDay(row, index)
}
function editorSnapshot() {
  const activity = { ...form.value }
  let guarantees = guaranteeList.value
  if (originalLogistics && sameDraftContent(activity.logisticsServicesBlocks, originalLogistics.blocks)) {
    activity.logisticsServicesBlocks = originalLogistics.raw
    guarantees = originalLogistics.guarantees
  }
  return JSON.parse(JSON.stringify({ activity, activityBaseline: activityBaseline.value,
    booking: bookingDraft.value, itineraries: itineraryList.value.map(serializeDay), guarantees }))
}
async function refreshServerDrafts() {
  const request = ++draftListRequest, owner = userStore.id
  if (!owner) { serverDrafts.value = []; serverDraftsLoading.value = false; return null }
  serverDraftsLoading.value = true
  try {
    const rows = (await listServerDrafts()).data
    if (request !== draftListRequest || owner !== userStore.id) return null
    if (!Array.isArray(rows)) throw new Error('草稿箱返回格式异常')
    serverDrafts.value = rows; serverDraftsError.value = ''
    return rows
  } catch {
    if (request === draftListRequest) serverDraftsError.value = '服务器草稿箱加载失败，请重试。'
    return null
  } finally { if (request === draftListRequest) serverDraftsLoading.value = false }
}
function rememberServerDraft(value) {
  // Invalidate list requests started before this acknowledged save.
  ++draftListRequest; serverDraftsLoading.value = false; serverDraftsError.value = ''
  const { content, ...summary } = value
  summary.title = content.activity.title || ''
  serverDrafts.value = [summary, ...serverDrafts.value.filter(item => item.id !== value.id)]
}
function sameDraftContent(left, right) {
  if (left === right) return true
  if (!left || !right || typeof left !== 'object' || typeof right !== 'object') return false
  if (Array.isArray(left) !== Array.isArray(right)) return false
  const keys = Object.keys(left)
  return keys.length === Object.keys(right).length && keys.every(key => Object.hasOwn(right, key) && sameDraftContent(left[key], right[key]))
}
// A timed-out write may already be committed. Only a matching server record confirms the outcome.
async function confirmDraftWrite(id, send, matches, unavailable) {
  let conflict
  try {
    const { data } = await send()
    if (matches(data)) return data
  } catch (error) {
    if (error?.response?.status === 409 || error?.code === 409) conflict = error
    else if (Number.isInteger(error?.code) || (error?.response && error.response.status < 500)) throw error
  }
  const current = await getServerDraft(id, true).catch(() => null)
  if (matches(current?.data)) return current.data
  if (conflict && current?.data) {
    const detail = conflict.response?.data?.msg || conflict.response?.data?.message || conflict.message
    const actionable = typeof detail === 'string' && /[\u4e00-\u9fff]/.test(detail) && !detail.includes('409')
    throw new Error(actionable ? detail : '服务器返回了冲突提示，请保留当前页面，核对最新草稿后再发布')
  }
  throw Object.assign(new Error(unavailable), { unconfirmed: true })
}
async function deleteCloudDraft(draft) {
  try {
    await ElMessageBox.confirm('删除这份服务器草稿？已发布的活动不受影响。', '删除草稿', { confirmButtonText: '删除草稿', cancelButtonText: '保留', type: 'warning' })
    await deleteServerDraft(draft.id, draft.version)
    await refreshServerDrafts()
  } catch { /* Preserve the list on request failure. */ }
}
async function openCloudDraft(draft) {
  if (open.value || editorBusy.value) return
  restoringDraft.value = true
  try {
    const value = (await getServerDraft(draft.id)).data
    if (value.state !== 'DRAFT') { proxy.$modal.msgWarning('这份草稿已发布，请从活动列表重新编辑。'); refreshServerDrafts(); return }
    reset()
    if (value.activityId) liveEditorContent = (await getActivityEditor(value.activityId)).data.content
    serverDraft.value = { id: value.id, version: value.version }
    baseRevision.value = value.baseRevision
    prepareDraft(value.activityId)
    const upgraded = loadEditorContent(value.content, value.activityId)
    activityBaseline.value = value.content.activityBaseline || value.content.activity
    open.value = true; title.value = '编辑活动草稿'
    bookingDraft.value = value.content.booking || null
    await restoreBookingInEditor()
    savedForm.value = JSON.stringify(form.value)
    savedSnapshot.value = upgraded || !sameDraftContent(bookingDraft.value, value.content.booking || null) ? '' : JSON.stringify(editorSnapshot())
    serverSavedAt.value = value.updatedAt
  } catch (error) { proxy.$modal.msgError(error.message || '草稿读取失败，请重试。') }
  finally { restoringDraft.value = false }
}
async function handleUnpublish(row) {
  try {
    await ElMessageBox.confirm('下架后，小程序不再展示这个活动。已有报名记录会保留。', '下架活动', { confirmButtonText: '确认下架', cancelButtonText: '取消', type: 'warning' })
    await unpublishActivity(row.activityId); getList(); proxy.$modal.msgSuccess('活动已下架')
  } catch { /* Request errors are displayed by the shared client. */ }
}

const data = reactive({
  form: {},
  queryParams: {
    pageNum: 1,
    pageSize: 10,
    title: undefined,
    gatherPlace: undefined,
    category: undefined,
    recruitStatus: undefined,
    status: undefined
  },
  rules: {
    officialArticleUrl: [{ validator: (_rule, value, done) => done(!value?.trim() || normalizeOfficialArticleUrl(value) ? undefined : new Error('请粘贴已发布的公众号文章 HTTPS 链接')), trigger: 'blur' }],
    title: [{ required: true, message: '活动名称不能为空', trigger: 'blur' }],
    category: [{ required: true, message: '活动分类不能为空', trigger: 'change' }]
  }
})

const { queryParams, form, rules } = toRefs(data)

const articlePreviewUrl = computed(() => normalizeOfficialArticleUrl(form.value.officialArticleUrl))

/** 查询活动列表 */
function getList() {
  loading.value = true
  listActivity(queryParams.value).then(response => {
    activityList.value = response.rows
    total.value = response.total
  }).catch(() => {
    activityList.value = []
    total.value = 0
  }).finally(() => {
    loading.value = false
  })
}

const savedForm = ref('')
const saveError = ref('')
const submitting = ref(false)
const validating = ref(false)
const restoringDraft = ref(false)
const editorBusy = computed(() => submitting.value || validating.value || mediaUploading.value || restoringDraft.value)
const userStore = useUserStore()
const availableDrafts = ref([]), pendingDraft = ref(null), bookingDraft = ref(null)
function updateBookingDraft(value) {
  if (!restoringDraft.value && !contentMode.value) bookingDraft.value = value
}
async function restoreBookingInEditor() {
  await nextTick()
  const editor = bookingSettingsRef.value
  if (!editor || contentMode.value) return
  const stored = bookingDraft.value
  await editor.restoreDraft(stored)
  await nextTick()
  // Older local backups store field changes; normal publication requires full trip values.
  if (stored && !stored.values && editor.localDraft) bookingDraft.value = editor.localDraft
}
async function changeEditorMode(mode) {
  if (editorBusy.value || mode === editorMode.value) return
  editorMode.value = mode
  saveError.value = ''
  if (mode === 'content') return
  restoringDraft.value = true
  try {
    await restoreBookingInEditor()
  } catch (error) {
    editorMode.value = 'content'
    saveError.value = error.message || '团期草稿暂时无法读取，请重新打开后重试。'
  } finally { restoringDraft.value = false }
}
const draftStored = ref(false), draftSavedAt = ref(0), draftStorageError = ref(''), draftRecoveryError = ref('')
let draftOwner = '', activeDraftId = ''
function refreshDrafts() {
  try { availableDrafts.value = listActivityDrafts(localStorage, userStore.id) }
  catch { availableDrafts.value = [] }
}
watch(() => userStore.id, () => { refreshDrafts(); refreshServerDrafts() }, { immediate: true })
function persistDraft() {
  if (!open.value || pendingDraft.value || restoringDraft.value || !draftOwner || !activeDraftId) return false
  try {
    const baseline = JSON.parse(savedForm.value || '{}')
    const changes = draftChanges(form.value, baseline, activityDraftFields)
    if (JSON.stringify(editorSnapshot()) === savedSnapshot.value) {
      removeActivityDraft(localStorage, draftOwner, activeDraftId)
      draftStored.value = false
    } else {
      const updatedAt = Date.now()
      writeActivityDraft(localStorage, draftOwner, {
        id: activeDraftId, activityId: form.value.activityId || null,
        title: form.value.title, updatedAt, changes, booking: bookingDraft.value,
        snapshot: editorSnapshot(), serverDraft: serverDraft.value, baseRevision: baseRevision.value
      })
      draftStored.value = true
      draftSavedAt.value = updatedAt
    }
    draftStorageError.value = ''
    refreshDrafts()
    return draftStored.value
  } catch {
    draftStored.value = false
    draftStorageError.value = '本机草稿保存失败，请先复制编辑内容，再刷新或重新登录。'
    return false
  }
}
watch([form, bookingDraft, itineraryList], persistDraft, { deep: true, flush: 'post' })
async function saveDraft() {
  if (editorBusy.value || pendingDraft.value) return
  submitting.value = true; saveError.value = ''
  try { return await persistServerDraft(false) }
  finally { submitting.value = false }
}
async function persistServerDraft(quiet) {
  try {
    await nextTick()
    persistDraft()
    const content = editorSnapshot()
    if (!serverDraft.value) serverDraft.value = { id: crypto.randomUUID(), version: 0 }
    persistDraft() // Keep the idempotency key if the response is lost.
    const draft = { ...serverDraft.value, activityId: form.value.activityId ? Number(form.value.activityId) : null, baseRevision: baseRevision.value, content }
    const saved = await confirmDraftWrite(draft.id, () => saveServerDraft(draft), row =>
      row?.id === draft.id && row.activityId === draft.activityId && row.baseRevision === draft.baseRevision
      && row.state === 'DRAFT' && Number.isInteger(row.version) && row.version > 0 && row.version >= draft.version
      && sameDraftContent(row.content, content), '尚未确认服务器已保存这次修改，请重试')
    rememberServerDraft(saved)
    serverDraft.value = { id: saved.id, version: saved.version }
    savedSnapshot.value = JSON.stringify(content)
    serverSavedAt.value = saved.updatedAt
    persistDraft() // Only discard the backup if the editor still matches this saved snapshot.
    refreshDrafts(); refreshServerDrafts()
    if (!quiet) proxy.$modal.msgSuccess('草稿已保存到服务器，尚未发布到小程序。')
    return true
  } catch (error) {
    persistDraft()
    saveError.value = `保存未确认：${(error?.message || '请重试').replace(/[。！]+$/, '')}。${draftStored.value ? '当前内容已备份到本机。' : '请保留当前编辑窗口。'}`
    return false
  }
}
function prepareDraft(activityId, selectedDraft) {
  draftOwner = String(userStore.id || '')
  activeDraftId = crypto.randomUUID()
  refreshDrafts()
  pendingDraft.value = selectedDraft || availableDrafts.value.find(item => (item.activityId || null) === (activityId || null)) || null
}
async function restoreSavedDraft(contentOnly = false) {
  const draft = pendingDraft.value
  if (!draft || restoringDraft.value) return
  restoringDraft.value = true
  try {
    if (draft.snapshot) {
      loadEditorContent(draft.snapshot, draft.activityId)
      activityBaseline.value = draft.snapshot.activityBaseline || {}
      serverDraft.value = draft.serverDraft || null
      baseRevision.value = draft.baseRevision || ''
    } else form.value = applyDraftChanges(form.value, draft.changes, activityDraftFields)
    // If the trip is now locked, retain its original draft separately for reference.
    activeDraftId = contentOnly ? crypto.randomUUID() : draft.id
    bookingDraft.value = contentOnly ? null : (draft.booking ?? draft.snapshot?.booking ?? null)
    if (!contentOnly) await restoreBookingInEditor()
    pendingDraft.value = null
    await nextTick()
    proxy.$modal.msgSuccess(contentOnly ? '活动内容已恢复，原团期草稿仍保留。' : '备份已恢复，请保存草稿后再发布。')
  } catch (error) {
    draftRecoveryError.value = error.message || '草稿恢复失败，原草稿仍保留。'
    proxy.$modal.msgError(draftRecoveryError.value)
  }
  finally { restoringDraft.value = false }
  persistDraft()
}
async function discardSavedDraft(draft) {
  try {
    await ElMessageBox.confirm('仅删除这份本机草稿，服务器上的活动不受影响。', '删除草稿', { type: 'warning', confirmButtonText: '删除草稿', cancelButtonText: '保留草稿' })
    removeActivityDraft(localStorage, userStore.id, draft.id)
    refreshDrafts()
    return true
  } catch { return false }
}
async function discardPendingDraft() {
  if (await discardSavedDraft(pendingDraft.value)) pendingDraft.value = null
}
function openSavedDraft(draft) {
  if (draft.activityId) handleUpdate({ activityId: draft.activityId }, draft)
  else handleAdd(draft)
}
function preserveBeforeRelogin(event) {
  if (persistDraft() && !mediaUploading.value) event.detail.saved = true
}
const hasUnsavedChanges = computed(() => open.value && JSON.stringify(editorSnapshot()) !== savedSnapshot.value)
async function mayLeaveEditor() {
  if (editorBusy.value) {
    proxy.$modal.msgWarning('正在上传或保存，请完成后再关闭。')
    return false
  }
  if (pendingDraft.value || !hasUnsavedChanges.value) return true
  const preserved = persistDraft()
  try {
    await ElMessageBox.confirm(preserved ? '当前修改尚未保存到服务器，仅有本机备份。是否保留备份并关闭？' : '活动还有未保存的修改，离开后这些内容会丢失。', '尚未保存', {
      confirmButtonText: preserved ? '保留本机备份并关闭' : '放弃修改', cancelButtonText: '继续编辑', type: 'warning',
      closeOnClickModal: false
    })
    return true
  } catch { return false }
}
async function closeActivityDialog(done) {
  if (!await mayLeaveEditor()) return
  done()
  reset()
}
async function cancel() {
  if (!await mayLeaveEditor()) return
  open.value = false
  reset()
}
function warnBeforeUnload(event) {
  persistDraft()
  if (!open.value || (!hasUnsavedChanges.value && !editorBusy.value)) return
  event.preventDefault()
  event.returnValue = ''
}
onMounted(() => {
  window.addEventListener('beforeunload', warnBeforeUnload)
  window.addEventListener('feiying:preserve-editor', preserveBeforeRelogin)
})
onBeforeUnmount(() => {
  persistDraft()
  window.removeEventListener('beforeunload', warnBeforeUnload)
  window.removeEventListener('feiying:preserve-editor', preserveBeforeRelogin)
})
onBeforeRouteLeave(async () => {
  if (!open.value) return true
  if (!await mayLeaveEditor()) return false
  open.value = false
  reset()
  return true
})

function reset() {
  editorMode.value = 'content'
  originalDays.clear(); originalLogistics = null; liveEditorContent = null
  guaranteeList.value = []; comparisonOpen.value = false; comparison.value = null
  serverDraft.value = null; baseRevision.value = ''; activityBaseline.value = {}; serverSavedAt.value = 0
  itineraryList.value = []
  for (const key of Object.keys(dayUploads)) delete dayUploads[key]
  pendingDraft.value = null
  bookingDraft.value = null
  draftStored.value = false
  draftSavedAt.value = 0
  draftStorageError.value = ''
  draftRecoveryError.value = ''
  activeDraftId = ''
  saveError.value = ''
  bookingEditorKey.value += 1
  noticeExpanded.value = []
  form.value = {
    activityId: undefined,
    title: undefined,
    image: undefined,
    galleryImages: [],
    video: '',
    category: '重越野',
    dateText: undefined,
    scheduleText: '',
    durationText: undefined,
    location: undefined,
    gatherPlace: undefined,
    endPlace: '',
    waypoints: '',
    routeText: undefined,
    price: 0,
    rating: 5,
    commentCount: 0,
    recruitStatus: '招募中',
    joined: 0,
    capacity: 20,
    isFeatured: 'N',
    intro: undefined,
    introBlocks: null,
    vehicleRequirementsBlocks: null,
    logisticsServicesBlocks: [],
    feeIncludesBlocks: null,
    feeExcludesBlocks: null,

    officialArticleUrl: '',
    guideQrImage: '',
    riskNotice: undefined,
    orderNum: 0,
    status: '0',
    remark: undefined
  }
  proxy.resetForm('activityRef')
  savedForm.value = JSON.stringify(form.value)
  savedSnapshot.value = JSON.stringify(editorSnapshot())
}

function handleQuery() {
  queryParams.value.pageNum = 1
  getList()
}

function resetQuery() {
  proxy.resetForm('queryRef')
  handleQuery()
}

function handleSelectionChange(selection) {
  ids.value = selection.map(item => item.activityId)
  single.value = selection.length != 1
  multiple.value = !selection.length
}

function handleAdd(selectedDraft) {
  if (openingEditor.value || open.value || editorBusy.value) return
  reset()
  prepareDraft(null, selectedDraft?.id ? selectedDraft : null)
  open.value = true
  title.value = '添加越野活动'
}

async function handleUpdate(row, selectedDraft, section) {
  if (openingEditor.value || open.value || editorBusy.value) return
  openingEditor.value = true
  const activityId = row.activityId || ids.value[0]
  try {
    if (!selectedDraft) {
      // Never treat an unloaded/stale draft list as proof that no draft exists.
      const drafts = await refreshServerDrafts()
      if (!drafts) { proxy.$modal.msgWarning('尚未确认最新草稿，请重试；不会打开旧版内容。'); return }
      const existing = drafts.find(item => String(item.activityId) === String(activityId))
      if (existing) { await openCloudDraft(existing); await revealSection(section); return }
    }
    const response = await getActivityEditor(activityId)
    reset()
    liveEditorContent = response.data.content
    loadEditorContent(response.data.content, activityId)
    activityBaseline.value = JSON.parse(JSON.stringify(response.data.content.activity))
    baseRevision.value = response.data.baseRevision
    savedForm.value = JSON.stringify(form.value)
    savedSnapshot.value = JSON.stringify(editorSnapshot())
    prepareDraft(activityId, selectedDraft)
    open.value = true; title.value = '编辑活动草稿'
    await revealSection(section)
  } catch { /* Do not replace a loaded editor on failed reads. */ }
  finally { openingEditor.value = false }
}
async function revealSection(section) {
  await nextTick()
  if (section === 'notices') noticeExpanded.value = ['logisticsServicesBlocks']
  await nextTick()
  const target = section === 'itinerary' ? itinerarySection.value : section === 'notices' ? noticeSection.value : null
  target?.scrollIntoView({ block: 'start' })
}
function reportSaveError(message) {
  saveError.value = `尚未发布：${message}。可点击“保存草稿”保留当前内容。`
  proxy.$modal.msgError(saveError.value)
}
async function compareLatest() {
  if (editorBusy.value || pendingDraft.value) return
  if (hasUnsavedChanges.value && !await saveDraft()) return
  submitting.value = true
  try {
    comparison.value = (await compareServerDraft(serverDraft.value.id, serverDraft.value.version)).data
    comparisonOpen.value = true
  } catch (error) { saveError.value = error.message || '核对失败，草稿仍保留，请重试。' }
  finally { submitting.value = false }
}
async function reconcileLatest(choices) {
  reconciling.value = true
  try {
    const latest = (await getActivityEditor(form.value.activityId)).data.content
    const value = (await reconcileServerDraft(serverDraft.value.id, { version: comparison.value.version, latestRevision: comparison.value.latestRevision, choices })).data
    rememberServerDraft(value)
    liveEditorContent = latest
    restoringDraft.value = true
    const upgraded = loadEditorContent(value.content, value.activityId)
    activityBaseline.value = value.content.activityBaseline
    baseRevision.value = value.baseRevision
    serverDraft.value = { id: value.id, version: value.version }
    serverSavedAt.value = value.updatedAt
    await nextTick()
    savedSnapshot.value = upgraded ? '' : JSON.stringify(editorSnapshot())
    savedForm.value = JSON.stringify(form.value)
    saveError.value = ''; comparisonOpen.value = false
    persistDraft(); refreshServerDrafts()
    proxy.$modal.msgSuccess(contentMode.value ? '已核对并保存草稿，请检查后发布图文。' : '已核对并保存草稿，请检查内容后点击“发布到小程序”。')
  } catch (error) {
    comparisonOpen.value = false
    saveError.value = `${error.message || '合并失败'}。请再次点击“核对最新活动”；原草稿仍保留。`
  } finally { restoringDraft.value = false; reconciling.value = false }
}
async function publishOnlyContent() {
  if (!canPublishContent.value || editorBusy.value || pendingDraft.value) return
  await changeEditorMode('content')
  await nextTick()
  await submitForm()
}
async function submitForm() {
  if (editorBusy.value || pendingDraft.value) return
  validating.value = true
  const publishContent = contentMode.value
  if (publishContent) submitting.value = true
  try {
    await nextTick()
    persistDraft(); saveError.value = ''
    let invalidFields
    const contentFields = ['title', 'officialArticleUrl'].filter(field => form.value[field] !== activityBaseline.value[field])
    const formRef = proxy.$refs.activityRef
    const validation = publishContent
      ? (contentFields.length ? formRef.validateField(contentFields) : Promise.resolve(true))
      : formRef.validate()
    const valid = await validation.catch(fields => { invalidFields = fields; return false })
    if (!valid) {
      const firstField = Object.keys(invalidFields || {})[0]
      reportSaveError(invalidFields?.[firstField]?.[0]?.message || '请检查必填项')
      if (firstField) proxy.$refs.activityRef.scrollToField(firstField)
      return
    }
    const routeChanged = form.value.routeText !== activityBaseline.value.routeText
    if ((!form.value.activityId || routeChanged) && routeOverviewRef.value && !routeOverviewRef.value.validate()) {
      reportSaveError(routeOverviewRef.value.error); proxy.$refs.activityRef.scrollToField('routeText'); return
    }
    if (!publishContent && bookingSettingsRef.value && !await bookingSettingsRef.value.validateForPublish()) {
      reportSaveError(bookingSettingsRef.value.error); await nextTick(); bookingSettingsRef.value.revealError(); return
    }
    const days = itineraryList.value
    const hasInvalidLabel = day => Array.from(day.dayLabel || '').length > 20
    const hasInvalidBody = day => !day.title?.trim() || !day.descriptionBlocks?.some(block => block.type === 'image' ? block.src : block.text?.trim())
    // Old routes can contain incomplete days. Only newly submitted day data needs correction.
    let daysToCheck = days
    if (form.value.activityId && days.some(day => hasInvalidLabel(day) || hasInvalidBody(day))) {
      if (!liveEditorContent) liveEditorContent = (await getActivityEditor(form.value.activityId)).data.content
      const unchanged = [...(liveEditorContent.itineraries || [])]
      daysToCheck = days.map((day, index) => {
        const outgoing = serializeDay(day, index)
        const match = unchanged.findIndex(live => sameDraftContent(live, outgoing))
        if (match < 0) return day
        unchanged.splice(match, 1)
        return null
      })
    }
    const invalidLabel = daysToCheck.findIndex(day => day && hasInvalidLabel(day))
    if (invalidLabel >= 0) {
      reportSaveError(`第${invalidLabel + 1}天的天数标记最多20字，请将路线名称填写到当天标题`)
      const row = itinerarySection.value?.querySelectorAll('.draft-detail-card')[invalidLabel]
      row?.scrollIntoView({ block: 'center' }); row?.querySelector('input')?.focus({ preventScroll: true })
      return
    }
    const invalidDay = daysToCheck.findIndex(day => day && hasInvalidBody(day))
    if (invalidDay >= 0) {
      reportSaveError(!itineraryList.value[invalidDay].title?.trim() ? `请填写第${invalidDay + 1}天的当天标题` : `请添加第${invalidDay + 1}天的当天图文，或移除空白项目`)
      const row = itinerarySection.value?.querySelectorAll('.draft-detail-card')[invalidDay]
      row?.scrollIntoView({ block: 'center' })
      row?.querySelector('textarea')?.focus({ preventScroll: true })
      return
    }
    const validatedSnapshot = JSON.stringify(editorSnapshot())
    if (!publishContent) {
      try {
        const scope = form.value.activityId ? '将保存当前修改，并把活动图文、团期和运营设置一起发布到小程序。' : '将保存并上架这个新活动，客户可在小程序查看活动图文和已配置的团期。'
        await ElMessageBox.confirm(scope, '发布到小程序', { confirmButtonText: '确认发布', cancelButtonText: '继续编辑', type: 'warning' })
      } catch { return }
    }
    submitting.value = true
    await nextTick()
    if (JSON.stringify(editorSnapshot()) !== validatedSnapshot) { reportSaveError('内容已变化，请核对后再次发布'); return }
    if ((!serverDraft.value?.version || hasUnsavedChanges.value) && !await persistServerDraft(true)) return
    if (hasUnsavedChanges.value) { reportSaveError('保存期间内容已变化，请核对后再次发布'); return }
    const { id, version } = serverDraft.value
    const activityId = Number(form.value.activityId) || null
    const publish = publishContent ? publishDraftContent : publishServerDraft
    const saved = await confirmDraftWrite(id, () => publish(id, version), row => {
      if (row?.id !== id || !Number.isSafeInteger(row.activityId) || row.activityId < 1 || (activityId && row.activityId !== activityId)) return false
      return publishContent
        ? row.version === version + 1 && row.publishedContentVersion === version && ['DRAFT', 'PUBLISHED'].includes(row.state)
        : row.version === version && row.publishedContentVersion == null && row.state === 'PUBLISHED'
    }, '尚未确认发布结果，请在此页再次点击发布以核对结果')
    let message = activityId ? '活动图文、团期和运营设置已发布。' : '新活动已上架到小程序。'
    if (publishContent) message = saved.state === 'DRAFT' ? '图文已发布，团期与运营修改仍在服务器草稿箱。' : '图文已发布到小程序。'
    try { removeActivityDraft(localStorage, draftOwner, activeDraftId) } catch { /* Retain backup if unavailable. */ }
    activeDraftId = ''; draftStored.value = false; open.value = false
    refreshDrafts(); refreshServerDrafts(); getList()
    proxy.$modal.msgSuccess(message)
  } catch (error) {
    saveError.value = error?.unconfirmed ? `发布结果待核对：${error.message}。`
      : `发布未完成：${(error?.message || '请重试').replace(/[。！]+$/, '')}。`
  } finally { submitting.value = false; validating.value = false }
}

function handleDelete(row) {
  const activityIds = row.activityId || ids.value
  proxy.$modal.confirm('是否确认删除活动编号为"' + activityIds + '"的数据项？').then(function() {
    return delActivity(activityIds)
  }).then(() => {
    getList()
    proxy.$modal.msgSuccess('删除成功')
  }).catch(() => {})
}

function handleExport() {
  proxy.download('feiying/activity/export', {
    ...queryParams.value
  }, `activity_${new Date().getTime()}.xlsx`)
}

function openItinerary(row) { return handleUpdate(row, null, 'itinerary') }
function openNotices(row) { return handleUpdate(row, null, 'notices') }
function addItineraryRow() {
  const index = itineraryList.value.length
  itineraryList.value.push({ _key: crypto.randomUUID(), ...normalizeItineraryDay({ dayLabel: `D${index + 1}`, title: '', descriptionBlocks: [] }, index) })
}
function reindexItinerary() {
  itineraryList.value.forEach((day, index) => {
    if (/^(?:D(?:AY)?\s*\d+|第\s*\d+\s*天)$/i.test(day.dayLabel || '')) day.dayLabel = `D${index + 1}`
    day.orderNum = index + 1
  })
}
function moveItinerary(index, offset) { const [day] = itineraryList.value.splice(index, 1); itineraryList.value.splice(index + offset, 0, day); reindexItinerary() }
function removeItinerary(index) { itineraryList.value.splice(index, 1); reindexItinerary() }

getList()
</script>

<style scoped>
.activity-save-actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; }
.activity-save-actions > p, .activity-save-actions > .el-alert { flex-basis: 100%; width: 100%; margin: 0 0 8px; }
.activity-save-actions > .el-button { margin-left: 0; }
.draft-detail-section { margin: 18px 0 28px; }
.draft-detail-card { padding: 16px; margin-bottom: 16px; border: 1px solid var(--el-border-color); border-radius: 6px; }
.draft-day-actions { display: flex; justify-content: flex-end; gap: 12px; }
.activity-draft-box { margin-bottom: 20px; }
.activity-draft-box h2 { margin: 0 0 8px; font-size: 16px; }
.activity-draft-box > p { margin: 0 0 12px; font-size: 13px; color: var(--el-text-color-regular); }
.activity-draft-notice { margin-bottom: 16px; }
.activity-save-error { margin-bottom: 10px; text-align: left; }
.activity-editor-mode { margin-bottom: 20px; }
.activity-save-hint { margin: 0 0 12px; color: var(--el-text-color-regular); font-size: 13px; line-height: 1.6; }
.article-help { color: #606266; font-size: 13px; line-height: 1.6; margin: 8px 0; overflow-wrap: anywhere; }
.notice-editors { width: 100%; min-width: 0; }
.notice-editors__count { margin-left: 12px; color: #69747d; font-size: 12px; font-weight: normal; }
.notice-editors :deep(.el-collapse-item__header) { min-height: 52px; font-size: 15px; }
</style>
