import { defineMessages } from './i18n.tsx'

export const messages = defineMessages({
  en: {
    language: 'Language',
    signIn: 'Sign in',
    signingIn: 'Signing in…',
    signOut: 'Sign out',
    useDemo: 'Use the read-only demo account.',
    email: 'Email',
    password: 'Password',
    demoPassword: 'Demo password',
    wrongPassword: 'Email or password is incorrect.',
    signInFailed: 'Sign-in could not be checked.',
    signInFailedHint: 'The sign-in service did not respond. Start it with `npm run setup`, then try again.'
  },
  de: {
    language: 'Sprache',
    signIn: 'Anmelden',
    signingIn: 'Anmeldung läuft…',
    signOut: 'Abmelden',
    useDemo: 'Nutzen Sie das Demokonto mit Lesezugriff.',
    email: 'E-Mail',
    password: 'Passwort',
    demoPassword: 'Demo-Passwort',
    wrongPassword: 'E-Mail oder Passwort ist falsch.',
    signInFailed: 'Die Anmeldung konnte nicht geprüft werden.',
    signInFailedHint: 'Der Anmeldedienst hat nicht geantwortet. Starten Sie ihn mit `npm run setup` und versuchen Sie es erneut.'
  },
  es: {
    language: 'Idioma',
    signIn: 'Iniciar sesión',
    signingIn: 'Iniciando sesión…',
    signOut: 'Cerrar sesión',
    useDemo: 'Use la cuenta de demostración de solo lectura.',
    email: 'Correo electrónico',
    password: 'Contraseña',
    demoPassword: 'Contraseña de demostración',
    wrongPassword: 'El correo o la contraseña no son correctos.',
    signInFailed: 'No se pudo comprobar el inicio de sesión.',
    signInFailedHint: 'El servicio de inicio de sesión no respondió. Inícielo con `npm run setup` y vuelva a intentarlo.'
  }
})
