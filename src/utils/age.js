export const MIN_USER_AGE = 18

export function getMaxAdultBirthDate(minAge = MIN_USER_AGE) {
  const d = new Date()
  d.setFullYear(d.getFullYear() - minAge)
  return d.toISOString().split('T')[0]
}

export function isAtLeastAge(birthDateStr, minAge = MIN_USER_AGE) {
  if (!birthDateStr) return false
  const birth = new Date(birthDateStr)
  if (Number.isNaN(birth.getTime())) return false
  const today = new Date()
  let age = today.getFullYear() - birth.getFullYear()
  const monthDiff = today.getMonth() - birth.getMonth()
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age -= 1
  }
  return age >= minAge
}
