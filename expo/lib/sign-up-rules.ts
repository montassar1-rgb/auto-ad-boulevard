export const MIN_PASSWORD_LENGTH = 8;

/** Why a new account cannot be requested yet, or null when the form is ready to send. */
export function signUpProblem(email: string, password: string, confirmation: string): string | null {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return "Saisissez une adresse e-mail valide.";
  if (password.length < MIN_PASSWORD_LENGTH) return `Le mot de passe doit contenir au moins ${MIN_PASSWORD_LENGTH} caractères.`;
  if (password !== confirmation) return "Les deux mots de passe ne sont pas identiques.";
  return null;
}
