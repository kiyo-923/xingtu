import { ref } from 'vue';

/**
 * 列表多选（用于批量删除）
 * @param {(item: any) => number|string} getKey 取唯一标识，默认 item.id
 */
export function useSelection(getKey = (item) => item.id) {
  const selected = ref([]);

  const isSelected = (item) => selected.value.includes(getKey(item));

  function toggle(item) {
    const key = getKey(item);
    const idx = selected.value.indexOf(key);
    if (idx > -1) selected.value.splice(idx, 1);
    else selected.value.push(key);
  }

  function clear() {
    selected.value = [];
  }

  const allSelected = (list) =>
    list.length > 0 && list.every((item) => selected.value.includes(getKey(item)));

  function toggleAll(list) {
    if (allSelected(list)) clear();
    else selected.value = list.map(getKey);
  }

  return { selected, isSelected, toggle, toggleAll, clear, allSelected };
}
