import { LanguagePicker } from "../components/LanguagePicker.tsx"
import { useI18n } from "../i18n/index.ts"
import { useState } from "react"
import { AuthCard, AuthLogo, AuthTitle } from "../components/AuthCard.tsx"
import { Icon } from "../components/Icon.tsx"
import { readSignInError, signInUrl } from "../lib/signIn.ts"
import { buttonClass, ErrorText, Hint } from "../ui/index.ts"

// The sign-in screen: one button to the identity provider. After a failed attempt the server lands here with the reason
// in the address, which is shown once and taken out of the address.
export function AuthPage() {
  const { t } = useI18n()
  const [{ cleanPath, error }] = useState(() => {
    const read = readSignInError(window.location)
    if (read.error !== null) window.history.replaceState(window.history.state, "", read.cleanPath)
    return read
  })
  return (
    <AuthCard>
      <AuthLogo />
      <AuthTitle>Refrain</AuthTitle>
      <Hint className="text-center">{t("auth.intro")}</Hint>
      {error !== null && (
        <ErrorText className="text-center" role="alert">
          {t(`auth.error.${error}`)}
        </ErrorText>
      )}
      <a href={signInUrl(cleanPath)} className={buttonClass({ variant: "primary", className: "mt-2 min-h-12 w-full" })}>
        <Icon name="login" />
        {t("auth.submit")}
      </a>
      <LanguagePicker className="mt-5 justify-center" />
    </AuthCard>
  )
}
