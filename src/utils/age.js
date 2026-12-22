export const MIN_LEGAL_AGE = 18
export const MIN_USER_AGE = MIN_LEGAL_AGE

export function getMaxAdultBirthDate(referenceOrAge = new Date()) {
  const isAgeNumber = typeof referenceOrAge === 'number'
  const minAge = isAgeNumber ? referenceOrAge : MIN_LEGAL_AGE
  const referenceDate = isAgeNumber ? new Date() : referenceOrAge
  const cutoff = new Date(
    referenceDate.getFullYear() - minAge,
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

export function isAtLeastAge(birthDateStr, minAge = MIN_USER_AGE, referenceDate = new Date()) {
  const age = calculateAgeFromBirthDate(birthDateStr, referenceDate)
  return age !== null && age >= minAge
}

export function isAdultBirthDate(birthDateStr, referenceDate = new Date()) {
  return isAtLeastAge(birthDateStr, MIN_LEGAL_AGE, referenceDate)
}
