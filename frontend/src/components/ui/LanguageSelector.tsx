import { useTranslation } from 'react-i18next'

import { getDirection } from '@/i18n/config'

import { Select } from './Select'

const languages = [
  { value: 'en', label: 'English' },
  { value: 'es', label: 'Español' },
  { value: 'fr', label: 'Français' },
  { value: 'zh', label: '中文' },
  { value: 'ar', label: 'العربية' }
]

export function LanguageSelector() {
  const { i18n } = useTranslation()

  const handleLanguageChange = (value: string) => {
    i18n.changeLanguage(value)
    document.documentElement.dir = getDirection(value)
    document.documentElement.lang = value
  }

  return (
    <Select
      value={i18n.language}
      onValueChange={handleLanguageChange}
      options={languages}
      placeholder="Select language"
    />
  )
}
