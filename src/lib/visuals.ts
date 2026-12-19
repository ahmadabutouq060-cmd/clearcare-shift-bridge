import heroDentalAi from "@/assets/hero-dental-ai.webp";
import studentClinic from "@/assets/student-clinic.webp";
import dentistPatient from "@/assets/dentist-patient.webp";
import endodontics from "@/assets/specialty-endodontics.webp";
import oralSurgery from "@/assets/specialty-oral-surgery.webp";
import periodontology from "@/assets/specialty-periodontology.webp";
import orthodontics from "@/assets/specialty-orthodontics.webp";
import restorative from "@/assets/specialty-restorative.webp";
import prosthodontics from "@/assets/specialty-prosthodontics.webp";
import pediatric from "@/assets/specialty-pediatric.webp";
import oralMedicine from "@/assets/specialty-oral-medicine.webp";
import emergencies from "@/assets/specialty-emergencies.webp";

export const landingVisuals = {
  hero: heroDentalAi,
  student: studentClinic,
  dentist: dentistPatient,
};

type SpecialtyVisual = { src: string; alt: string; altAr: string };

const visuals: Record<string, SpecialtyVisual> = {
  Endodontics: { src: endodontics, alt: "Educational cutaway illustration of a molar and its root canals", altAr: "رسم تعليمي مقطعي لضرس وقنواته الجذرية" },
  "Oral Surgery": { src: oralSurgery, alt: "Sterile oral surgery training instruments beside a dental manikin", altAr: "أدوات معقمة للتدريب على جراحة الفم بجانب مجسم تدريب" },
  Periodontology: { src: periodontology, alt: "Educational illustration of teeth, gingiva and periodontal support", altAr: "رسم تعليمي للأسنان واللثة والأنسجة الداعمة" },
  Orthodontics: { src: orthodontics, alt: "Orthodontic study model with ceramic braces and a dental mirror", altAr: "مجسم دراسي للتقويم مع دعامات خزفية ومرآة سنّية" },
  "Restorative Dentistry": { src: restorative, alt: "Restorative dentistry practice on a dental training manikin", altAr: "تدريب على طب الأسنان الترميمي باستخدام مجسم تعليمي" },
  Prosthodontics: { src: prosthodontics, alt: "Prosthodontic crowns, dental casts and an articulator in a teaching laboratory", altAr: "تيجان وقوالب سنّية وجهاز إطباق في مختبر تعليمي" },
  "Pediatric Dentistry": { src: pediatric, alt: "Dental student showing a child a toothbrush and tooth model", altAr: "طالبة طب أسنان تعرض على طفلة فرشاة ومجسمًا للأسنان" },
  "Oral Medicine": { src: oralMedicine, alt: "Clinician demonstrating an extraoral screening examination", altAr: "طبيبة توضّح الفحص السريري خارج الفم" },
  "Dental Emergencies": { src: emergencies, alt: "Organized dental emergency training kit in a modern clinic", altAr: "عدة تدريب منظمة لطوارئ الأسنان في عيادة حديثة" },
};

/** Specialty artwork is educational only; it is never presented as a patient's diagnostic image. */
export function specialtyVisual(specialty: string): SpecialtyVisual {
  return visuals[specialty] ?? {
    src: studentClinic,
    alt: "Dental student practising in a modern university simulation clinic",
    altAr: "طالب طب أسنان يتدرّب في عيادة محاكاة جامعية حديثة",
  };
}
