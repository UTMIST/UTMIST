"use client";

import React, { useState } from "react";
import Link from "next/link";
import type { Applicant } from "@/features/recruitment/types/admin";


export default function ApplicantProfileClient({ applicant, hasResume }: { applicant: Applicant; hasResume: boolean }) {
	const [notes, setNotes] = useState(applicant.notes);
	const [saving, setSaving] = useState(false);
	const [message, setMessage] = useState("");
	const applicationUrl = `/api/applications/${encodeURIComponent(applicant.id)}`;

	async function saveNotes() {
		setSaving(true);
		setMessage("");
		try {
			const response = await fetch(applicationUrl, {
				method: "PATCH",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ notes }),
			});
			setMessage(response.ok ? "Notes saved." : "Could not save notes.");
		} catch {
			setMessage("Could not save notes.");
		} finally {
			setSaving(false);
		}
	}

	return (
			<div className="w-full min-h-screen px-0 py-0 relative">
				<div className="max-w-4xl mx-auto pt-12 pb-8 px-8">
					<div className="justify-between flex mb-6">
					<h1 className="text-4xl font-extrabold tracking-tight">Applicant Dashboard</h1>
					<Link
						className="bg-white hover:bg-[#6b66e3] text-[#6b66e3] hover:text-white font-semibold px-5 py-2 rounded-3xl shadow border-2 border-[#6b66e3] transition-colors duration-200 flex items-center"
						href="/applicants"
					>
					&larr; Back
					</Link>
					</div>
					
					<div className="text-2xl font-bold text-gray-900 mb-2">{applicant.name}</div>
					<div className="text-xl text-gray-700 font-semibold mb-2">Role:
						<span className="font-semibold text-blue-700">{applicant.role}</span></div>
					
					<div className="flex flex-wrap items-center gap-8 mb-8">	
						<div className={`px-4 py-2 rounded-lg text-base font-semibold shadow-sm ${
							applicant.interviewStatus === "Scheduled" || applicant.interviewStatus === "Finished"
								? "bg-green-100 text-green-800 border border-green-200"
								: "bg-yellow-100 text-yellow-800 border border-yellow-200"
						}`}>
							Interview Status: {applicant.interviewStatus}
						</div>
						<div className={`px-4 py-2 rounded-lg text-base font-semibold shadow-sm ${
							applicant.applicationStatus === "Pending"
								? "bg-blue-100 text-blue-800 border border-blue-200"
								: applicant.applicationStatus === "Waitlisted"
								? "bg-yellow-100 text-yellow-800 border border-yellow-200"
								: "bg-gray-100 text-gray-800 border border-gray-200"
						}`}>
							Application Status: {applicant.applicationStatus}
						</div>
					</div>
					<div className="pr-8 pt-8 pb-8 mb-6">
						{hasResume && (
							<div className="mb-2 flex items-center text-lg">
								<span className="font-bold text-gray-700 mr-2">Resume:</span>
								<a href={`${applicationUrl}/resume`} className="text-blue-600 underline font-semibold ml-2">
									Download Resume
								</a>
							</div>
						)}
							<div className="mb-2 mt-8 flex items-center text-lg gap-8">
								<div className="flex items-center w-[50%]">
									<span className="font-bold text-gray-700 mr-2">Email:</span>
									<span className="text-gray-900">{applicant.email}</span>
								</div>
								<div className="flex items-center w-[50%]">
									<span className="font-bold text-gray-700 mr-2">Phone:</span>
									<span className="text-gray-900">{applicant.phone}</span>
								</div>
							</div>
						<div className="mb-2 mt-8 flex items-center text-lg">
							<span className="font-bold text-gray-700 mr-2">School:</span>
							<span className="text-gray-900">{applicant.school}</span>
						</div>
							<div className="mb-2 mt-4 flex items-center text-lg gap-8">
								<div className="flex items-center w-[50%]">
									<span className="font-bold text-gray-700 mr-2">Major:</span>
									<span className="text-gray-900">{applicant.major}</span>
								</div>
								<div className="flex items-center w-[50%]">
									<span className="font-bold text-gray-700 mr-2">Year:</span>
									<span className="text-gray-900">{applicant.year}</span>
								</div>
							</div>
						{applicant.questions.map(({ question, answer }, index) => (
							<div key={index} className="mt-8">
								<div className="mb-2 font-bold text-gray-800">{question}</div>
								<div className="text-gray-900 whitespace-pre-wrap">{answer}</div>
							</div>
						))}
					</div>
					<div className="bg-white border border-blue-100 rounded-2xl p-8 mb-6 shadow">
						<div className="mb-4 font-bold text-lg text-blue-700">Leave Notes:</div>
						<textarea
							className="w-full border border-blue-200 rounded-xl p-4 mb-4 min-h-[120px] text-base focus:outline-none focus:ring-2 focus:ring-blue-300"
							value={notes}
							onChange={e => setNotes(e.target.value)}
							placeholder="Type your notes here..."
							aria-label="Review notes"
							maxLength={10000}
						/>
						<button onClick={saveNotes} disabled={saving} className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-xl text-lg font-bold shadow transition-colors duration-200">Save Notes</button>
						{message && <p role="status">{message}</p>}
					</div>
				</div>
			</div>
	);
}
