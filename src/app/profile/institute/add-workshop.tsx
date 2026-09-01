'use client'

import React, { useState, FormEvent, ChangeEvent } from "react";
import { useRouter } from 'next/navigation';
import { BiArrowBack } from 'react-icons/bi';
import { FaUpload, FaLink } from "react-icons/fa";
import toast from "react-hot-toast";

interface WorkshopData {
  title: string;
  description: string;
  link: string;
  event_type: string;
  date: string;
}

export default function AddWorkshop() {
  const router = useRouter();

  const [data, setData] = useState<WorkshopData>({
    title: '',
    description: '',
    link: '',
    event_type: 'workshop',
    date: new Date().toISOString().slice(0, 16),
  });

  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!data.title.trim()) {
      toast.error("Title is required");
      return;
    }
    if (!data.description.trim()) {
      toast.error("Description is required");
      return;
    }

    setSubmitting(true);
    toast.loading('Publishing Workshop / Event...');

    try {
      const response = await fetch('/api/workshops/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      const resData = await response.json();
      toast.dismiss();

      if (response.ok) {
        toast.success("Workshop published successfully!");
        router.push('/workshops');
      } else {
        toast.error(resData.error || 'Failed to publish workshop');
      }

    } catch (error) {
      console.error(error);
      toast.dismiss();
      toast.error("An error occurred while publishing the workshop");
    } finally {
      setSubmitting(false);
    }
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setData(prevData => ({
      ...prevData,
      [name]: value
    }));
  };

  return (
    <main className="p-5 md:p-10 min-h-screen bg-gradient-to-b from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 text-gray-800 dark:text-gray-200">
      <section className="bg-white dark:bg-gray-800 py-4 px-6 rounded-xl shadow flex items-center gap-4 mb-8">
        <button
          onClick={() => router.back()}
          aria-label="Go back"
          className="text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300 transition-colors"
        >
          <BiArrowBack size={24} />
        </button>
        <h1 className="text-2xl font-bold text-indigo-700 dark:text-indigo-300">Add Workshop / Event</h1>
      </section>

      <section className="bg-white dark:bg-gray-800 p-6 md:p-8 rounded-xl shadow-lg">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-semibold mb-1" htmlFor="title">
                Title <span className="text-red-500">*</span>
              </label>
              <input
                className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-4 py-2.5 bg-gray-50 dark:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                id="title"
                name="title"
                value={data.title}
                onChange={handleInputChange}
                type="text"
                placeholder="e.g. AI & Machine Learning Seminar"
              />
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold mb-1" htmlFor="event_type">Event Type</label>
                <select
                  id="event_type"
                  name="event_type"
                  value={data.event_type}
                  onChange={handleInputChange}
                  className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-4 py-2.5 bg-gray-50 dark:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="workshop">Workshop</option>
                  <option value="seminar">Seminar</option>
                  <option value="other">Other Event</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1" htmlFor="date">Date & Time</label>
                <input
                  type="datetime-local"
                  id="date"
                  name="date"
                  value={data.date}
                  onChange={handleInputChange}
                  className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-4 py-2.5 bg-gray-50 dark:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold mb-1" htmlFor="description">
                Description <span className="text-red-500">*</span>
              </label>
              <textarea
                className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-4 py-2.5 bg-gray-50 dark:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                id="description"
                name="description"
                value={data.description}
                onChange={handleInputChange}
                rows={5}
                placeholder="Details about the workshop, speakers, topics, and prerequisites..."
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-1" htmlFor="link">
                Registration / Virtual Link
              </label>
              <div className="relative">
                <FaLink className="absolute left-3.5 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input
                  className="w-full border border-gray-300 dark:border-gray-600 rounded-lg pl-10 pr-4 py-2.5 bg-gray-50 dark:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  id="link"
                  name="link"
                  value={data.link}
                  onChange={handleInputChange}
                  type="url"
                  placeholder="https://zoom.us/j/... or registration link"
                />
              </div>
            </div>
          </div>

          <div className="flex gap-4 pt-4">
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 shadow-lg transition-all"
            >
              <FaUpload /> Publish Event
            </button>
            <button
              type="button"
              onClick={() => router.back()}
              className="px-8 border-2 border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-400 font-bold py-3 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            >
              Cancel
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}