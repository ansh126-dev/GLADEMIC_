import type { FacultyRecord, SubjectType } from '../types/academic';

export interface OfficialCourseDefinition {
  courseCode: string;
  codeSlug: string;
  name: string;
  subjectType: SubjectType;
  facultyId: string;
  facultyName: string;
  department: string;
}

export const OFFICIAL_COURSE_CATALOG: readonly OfficialCourseDefinition[] = [
  {
    courseCode: 'BECG 0011',
    codeSlug: 'BECG_0011',
    name: 'Digital Electronics and Embedded Systems',
    subjectType: 'Theory',
    facultyId: 'fac_sweta',
    facultyName: 'Sweta',
    department: 'Electronics & Communication Engineering',
  },
  {
    courseCode: 'BMAS 0112',
    codeSlug: 'BMAS_0112',
    name: 'Linear Algebra and Matrix Theory',
    subjectType: 'Theory',
    facultyId: 'fac_chandni_kumari',
    facultyName: 'Chandni Kumari',
    department: 'Mathematics',
  },
  {
    courseCode: 'BMEG 0008',
    codeSlug: 'BMEG_0008',
    name: 'Design Thinking I',
    subjectType: 'Theory',
    facultyId: 'fac_pankaj_sonia',
    facultyName: 'Pankaj Sonia',
    department: 'Mechanical Engineering & Design',
  },
  {
    courseCode: 'BCSG 0009',
    codeSlug: 'BCSG_0009',
    name: 'Foundation of AI',
    subjectType: 'Practical',
    facultyId: 'fac_sayantan_sinha',
    facultyName: 'Sayantan Sinha',
    department: 'Computer Engineering & Applications',
  },
  {
    courseCode: 'BCSG 0024',
    codeSlug: 'BCSG_0024',
    name: 'Problem Solving and Logic-I',
    subjectType: 'Practical',
    facultyId: 'fac_suresh_pratap_singh',
    facultyName: 'Suresh Pratap Singh',
    department: 'Computer Engineering & Applications',
  },
  {
    courseCode: 'BCSG 0810',
    codeSlug: 'BCSG_0810',
    name: 'Programming-I',
    subjectType: 'Practical',
    facultyId: 'fac_rishabh_tomar',
    facultyName: 'Rishabh Tomar',
    department: 'Computer Engineering & Applications',
  },
  {
    courseCode: 'BCSH 0801',
    codeSlug: 'BCSH_0801',
    name: 'Business Communication-I',
    subjectType: 'Practical',
    facultyId: 'fac_anjali_mehra',
    facultyName: 'Anjali Mehra',
    department: 'Humanities & Communication',
  },
  {
    courseCode: 'BECG 0809',
    codeSlug: 'BECG_0809',
    name: 'Digital Electronics and Embedded System Labs',
    subjectType: 'Practical',
    facultyId: 'fac_devendra_kumar',
    facultyName: 'Devendra Kumar',
    department: 'Electronics & Communication Engineering',
  },
] as const;

export const OFFICIAL_SUBJECT_NAMES = OFFICIAL_COURSE_CATALOG.map((c) => c.name);

export const OFFICIAL_FACULTY_MAP: Record<string, FacultyRecord> = Object.fromEntries(
  OFFICIAL_COURSE_CATALOG.map((course) => [
    course.facultyId,
    {
      id: course.facultyId,
      name: course.facultyName,
      designation: course.subjectType === 'Practical' ? 'Lab & Course Faculty' : 'Course Faculty',
      department: course.department,
      photoUrl: '',
    },
  ])
);
