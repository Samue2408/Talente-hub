export function getAge(fechaNacimiento: string): number | null {
  const birthDate = new Date(`${fechaNacimiento}T00:00:00.000Z`);
  if (
    Number.isNaN(birthDate.getTime()) ||
    birthDate.toISOString().slice(0, 10) !== fechaNacimiento
  ) {
    return null;
  }

  const today = new Date();
  let age = today.getFullYear() - birthDate.getUTCFullYear();
  if (
    today.getMonth() < birthDate.getUTCMonth() ||
    (today.getMonth() === birthDate.getUTCMonth() &&
      today.getDate() < birthDate.getUTCDate())
  ) {
    age -= 1;
  }
  return age >= 0 ? age : null;
}
