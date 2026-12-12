export interface ApplicantSummary {
  id: string;
  name: string;
  role: string;
  interviewStatus: string;
  applicationStatus: string;
}

export interface Applicant extends ApplicantSummary {
  questions: { question: string; answer: string }[];
  notes: string;
  email: string;
  phone: string;
  school: string;
  major: string;
  year: string;
}
