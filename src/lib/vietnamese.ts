/**
 * Loại bỏ dấu tiếng Việt để hỗ trợ tìm kiếm không phân biệt dấu và hoa/thường.
 */
export function removeDiacritics(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();
}

export function matchesSearch(text: string | undefined, query: string): boolean {
  if (!query.trim()) return true;
  if (!text) return false;
  return removeDiacritics(text).includes(removeDiacritics(query));
}
