/**
 * `in` / `array-contains-any` sorgu parti boyutu ve parti bölme.
 *
 * Eski belge deposu bu operatörlerde tek seferde en fazla 30 değer kabul
 * ediyordu; parti boyutu (30) sorgu boyutlarını sınırlı tutmak için korunur. Kod
 * tabanında bu sınır uzun süre `values.slice(0, 30)` ile "çözülmüştü": 30'dan
 * çok üyeli bir laboratuvar havuzunda kalan üyelerin stoğu SESSİZCE hiç
 * okunmuyor, panel eksik stok gösteriyordu. Doğru davranış listeyi partilere
 * bölüp hepsini okumaktır.
 *
 * Veri katmanına bağımlı değildir; testlerde doğrudan kullanılabilir.
 */

export const IN_QUERY_CHUNK_SIZE = 30;

/**
 * Değerleri tekilleştirip `in` sorgusuna uygun partilere böler.
 *
 * Boş/undefined değerler ayıklanır (sorguda anlamsızdır) ve boş girdi
 * boş dizi döndürür — çağıran taraf sorguyu hiç kurmadan çıkabilir. Bu, boş
 * dizi ile `where(field, 'in', [])` çağrılıp hata fırlatılmasını önler.
 */
export function chunkForIn<T>(values: T[], size = IN_QUERY_CHUNK_SIZE): T[][] {
  if (size < 1) throw new RangeError('Parti boyu en az 1 olmalıdır.');
  const unique = Array.from(new Set(values.filter(Boolean)));
  const out: T[][] = [];
  for (let i = 0; i < unique.length; i += size) out.push(unique.slice(i, i + size));
  return out;
}
