import { LOCALES, useI18n } from "../i18n/index.ts"
import type { Locale } from "../i18n/index.ts"
import { ChipGroup, ChoiceChip } from "../ui/index.ts"

export function LanguagePicker({ className }: { readonly className?: string }) {
  const { locale, setLocale, t } = useI18n()
  return (
    <ChipGroup className={className} aria-label={t("common.language")}>
      {(Object.keys(LOCALES) as Array<Locale>).map((value) => (
        <ChoiceChip key={value} name="locale" checked={locale === value} onChange={() => setLocale(value)}>
          <span lang={value}>{LOCALES[value]}</span>
        </ChoiceChip>
      ))}
    </ChipGroup>
  )
}
