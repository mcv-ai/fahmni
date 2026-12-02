/** تحويل رسائل أخطاء المصادقة إلى عربية واضحة */

const ERROR_MAP: Record<string, string> = {
  "invalid login credentials": "البريد الإلكتروني أو كلمة المرور غير صحيحة",
  "user already registered": "هذا البريد مسجل بالفعل — جرّب تسجيل الدخول أو استعادة كلمة المرور",
  "email not confirmed": "لم يتم تأكيد بريدك الإلكتروني بعد — افتح بريدك واضغط رابط التأكيد",
  "password should be at least 6 characters": "كلمة المرور قصيرة جدًا (6 أحرف على الأقل)",
  "password should be at least 8 characters": "كلمة المرور قصيرة جدًا (8 أحرف على الأقل)",
  "unable to validate email address: invalid format": "صيغة البريد الإلكتروني غير صحيحة",
  "email address is invalid": "صيغة البريد الإلكتروني غير صحيحة",
  "signup requires a valid password": "أدخل كلمة مرور صالحة",
  "rate limit exceeded": "محاولات كثيرة متتالية — انتظر قليلًا ثم أعد المحاولة",
  "new password should be different from the old password": "كلمة المرور الجديدة يجب أن تختلف عن القديمة",
  "same password": "كلمة المرور الجديدة يجب أن تختلف عن القديمة",
  "user not found": "لا يوجد حساب بهذا البريد",
  "over_email_send_rate_limit": "تم إرسال رسائل كثيرة — انتظر دقائق ثم أعد المحاولة",
  "user_already_registered": "هذا البريد مسجل بالفعل",
};

export function arabicAuthError(message: string | undefined | null): string {
  if (!message) return "حدث خطأ غير متوقع — أعد المحاولة";
  const key = message.toLowerCase().trim();
  for (const [needle, translation] of Object.entries(ERROR_MAP)) {
    if (key.includes(needle)) return translation;
  }
  return "حدث خطأ غير متوقع — أعد المحاولة، وإن استمر تواصل معنا";
}
