// Next.js 환경 변수 직접 접근 (빌드 시 인라인화)
// Railway/Production 환경에서 환경 변수가 없으면 경고를 표시합니다.
const getEnvVar = (name: string, value: string | undefined, isServerOnly: boolean = false): string => {
  if (!value) {
    // 서버 전용 환경 변수는 클라이언트에서 경고하지 않음
    if (isServerOnly && typeof window !== 'undefined') {
      return ''
    }
    const errorMsg = `Warning: Environment variable ${name} is not set`
    if (process.env.NODE_ENV === 'production') {
      console.error(errorMsg)
    }
    return ''
  }
  return value
}

export const ENV = {
  SUPABASE_URL: getEnvVar('NEXT_PUBLIC_SUPABASE_URL', process.env.NEXT_PUBLIC_SUPABASE_URL),
  SUPABASE_ANON_KEY: getEnvVar('NEXT_PUBLIC_SUPABASE_ANON_KEY', process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
  SUPABASE_SERVICE_ROLE_KEY: getEnvVar('SUPABASE_SERVICE_ROLE_KEY', process.env.SUPABASE_SERVICE_ROLE_KEY, true),
}
