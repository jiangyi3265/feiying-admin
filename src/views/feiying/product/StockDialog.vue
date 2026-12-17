<template><el-dialog v-model="open" title="库存调整" width="480px" @closed="productId=0"><template v-if="stock"><p>实物库存 {{ stock.onHand }} · 订单锁定 {{ stock.reserved }} · 可售 {{ stock.available }}</p><el-form label-width="90px"><el-form-item label="变动数量"><el-input-number v-model="delta" :min="-1000000" :max="1000000" :precision="0" /></el-form-item><el-form-item label="原因"><el-input v-model="reason" maxlength="200" placeholder="填写入库、盘点或损耗原因" /></el-form-item></el-form><p>正数入库，负数扣减。不可低于订单锁定数量。</p></template><template #footer><el-button @click="open=false">取消</el-button><el-button type="primary" :loading="saving" :disabled="!stock || !delta || !reason.trim()" @click="save">保存调整</el-button></template></el-dialog></template>
<script setup>
import {getStock,adjustStock} from '@/api/feiying/shop'
const open=ref(false),stock=ref(null),productId=ref(0),delta=ref(0),reason=ref(''),saving=ref(false),requestId=ref('')
async function show(id){productId.value=id;stock.value=null;delta.value=0;reason.value='';requestId.value=`stock-${Date.now()}-${Math.random().toString(36).slice(2)}`;try{stock.value=(await getStock(id)).data;open.value=true}catch{}}
async function save(){if(saving.value)return;saving.value=true;try{stock.value=(await adjustStock(productId.value,{delta:delta.value,reason:reason.value.trim(),requestId:requestId.value})).data;open.value=false}catch{}finally{saving.value=false}}
defineExpose({show})
</script>
