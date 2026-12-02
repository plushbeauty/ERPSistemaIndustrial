/*
@REVISAO: REV-NFE-CHAVE-20261129-01
@DATA_REVISAO: 2026-11-29
@ALTERACOES: normaliza e valida a chave de acesso NF-e com dígito verificador.
@STATUS_APROVACAO: PENDENTE_VALIDACAO
*/
export function normalizeNfeAccessKey(value: string): string {
  return value.replace(/\D/g, '')
}

export function isValidNfeAccessKey(value: string): boolean {
  const normalized = normalizeNfeAccessKey(value)
  if (normalized.length !== 44) return false

  let weight = 2
  let sum = 0
  for (let index = normalized.length - 2; index >= 0; index -= 1) {
    sum += Number(normalized[index]) * weight
    weight = weight === 9 ? 2 : weight + 1
  }

  const remainder = sum % 11
  const checkDigit = remainder < 2 ? 0 : 11 - remainder
  return checkDigit === Number(normalized[43])
}

