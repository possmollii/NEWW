<template>
  <div class="filters-container">
    <div class="filter-grid">
      <!-- Колонка 1 -->
      <div class="filter-item">
        <label>По статусу</label>
        <select v-model="status">
          <option value="">Все</option>
          <option value="new">Новые</option>
          <option value="in_progress">В работе</option>
          <option value="done">Решено</option>
        </select>
      </div>

      <div class="filter-item">
        <label>По категории</label>
        <select v-model="category">
          <option value="">Все</option>
          <option value="air">Воздух</option>
          <option value="water">Вода</option>
        </select>
      </div>

      <!-- Колонка 2 -->
      <div class="filter-item">
        <label>Поиск по словам</label>
        <input type="text" v-model="keyword" placeholder="Введите слово" />
      </div>

      <div class="filter-item">
        <label>Просмотрено</label>
        <select v-model="viewed">
          <option value="">Все</option>
          <option value="yes">Да</option>
          <option value="no">Нет</option>
        </select>
      </div>

      <!-- Колонка 3 -->
      <div class="filter-item">
        <label>Дата от</label>
        <input type="date" v-model="dateFrom" />
      </div>

      <div class="filter-item">
        <label>Дата до</label>
        <input type="date" v-model="dateTo" />
      </div>
    </div>

    <!-- Блок кнопок под фильтрами -->
    <div class="filters-actions">
      <!-- Слева: галочка "Только в центре карты" -->
      <label class="only-in-center">
        <input type="checkbox" v-model="f.onlyInView" @change="push()" />
        Только в центре карты
      </label>

      <!-- Справа: кнопка сброса -->
      <button class="reset-btn" @click="resetAll">Сбросить фильтры</button>
    </div>
  </div>
</template>



<script setup>
import { computed, reactive, toRefs, watch, toRaw, ref } from 'vue'

const props = defineProps({
  modelValue: {
    type: Object,
    default: () => ({
      q: '',
      dateFrom: '',
      dateTo: '',
      statuses: [],
      types: [],
      seen: 'all',
      onlyInView: false,
      sortBy: 'created_at',
      sortDir: 'desc',
    }),
  },
  statusOptions: { type: Array, default: () => [] },
  typeOptions: { type: Array, default: () => [] },
})

const emit = defineEmits(['update:modelValue'])

const f = reactive({ ...props.modelValue })

watch(
  () => props.modelValue,
  (v) => Object.assign(f, v || {}),
  { deep: true, immediate: true }
)

function push() {
  emit('update:modelValue', JSON.parse(JSON.stringify(toRaw(f))))
}

function resetAll() {
  Object.assign(f, {
    q: '',
    dateFrom: '',
    dateTo: '',
    statuses: [],
    types: [],
    seen: 'all',
    onlyInView: false,
    sortBy: 'created_at',
    sortDir: 'desc',
  })
  push()
}
</script>


<style scoped>
.filters-container {
  background: white;
  padding: 20px;
  border-radius: 10px;
}

.filter-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr); /* три колонки */
  gap: 15px 20px; /* вертикальный и горизонтальный отступ */
}

.filter-item label {
  display: block;
  font-weight: 600;
  margin-bottom: 5px;
}

.filter-item input,
.filter-item select {
  width: 100%;
  padding: 5px 8px;
  border: 1px solid #ccc;
  border-radius: 5px;
}

/* блок кнопок под фильтрами */
.filters-actions {
  display: flex;
  justify-content: space-between; /* слева и справа */
  align-items: center;
  margin-top: 20px;
}

.only-in-center {
  display: flex;
  align-items: center;
  font-weight: 600;
}

.only-in-center input {
  margin-right: 8px;
}

.reset-btn {
  padding: 6px 12px;
  background-color: #7d7d7d;
  color: white;
  border: none;
  border-radius: 5px;
  cursor: pointer;
}

.reset-btn:hover {
  background-color: #d84747;
}
</style>

