export const MIN_LEGAL_AGE = 18

export function getMaxAdultBirthDate(referenceDate = new Date()) {
  const cutoff = new Date(
    referenceDate.getFullYear() - MIN_LEGAL_AGE,
    referenceDate.getMonth(),
    referenceDate.getDate()
  )
  const year = cutoff.getFullYear()
  const month = String(cutoff.getMonth() + 1).padStart(2, '0')
  const day = String(cutoff.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function calculateAgeFromBirthDate(birthDateStr, referenceDate = new Date()) {
  if (!birthDateStr || typeof birthDateStr !== 'string') return null
  const parts = birthDateStr.split('-').map(Number)
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return null
  const [year, month, day] = parts
  let age = referenceDate.getFullYear() - year
  const monthDiff = referenceDate.getMonth() + 1 - month
  if (monthDiff < 0 || (monthDiff === 0 && referenceDate.getDate() < day)) {
    age -= 1
  }
  return age
}

export function isAdultBirthDate(birthDateStr, referenceDate = new Date()) {
  const age = calculateAgeFromBirthDate(birthDateStr, referenceDate)
  return age !== null && age >= MIN_LEGAL_AGE
}
