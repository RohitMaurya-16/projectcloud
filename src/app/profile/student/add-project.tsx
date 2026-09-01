'use client'

import DropZone from "@/components/dropzone";
import { useState, FormEvent, ChangeEvent } from 'react';
import { BiArrowBack, BiX } from 'react-icons/bi';
import toast from "react-hot-toast";
import { FaUpload, FaPlus, FaGithub, FaExternalLinkAlt, FaCode } from "react-icons/fa";
import { useRouter } from "next/navigation";

export default function AddProject() {
  const router = useRouter();

  const [data, setData] = useState({
    title: '',
    description: '',
    repo_url: '',
    live_url: '',
  });

  const [techStack, setTechStack] = useState<string[]>([]);
  const [techInput, setTechInput] = useState('');
  const [cover, setCover] = useState<File[]>([]);

  const handleInputChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setData(prev => ({ ...prev, [name]: value }));
  };

  const addTech = () => {
    const trimmed = techInput.trim();
    if (trimmed && !techStack.includes(trimmed)) {
      setTechStack(prev => [...prev, trimmed]);
      setTechInput('');
    }
  };

  const removeTech = (tech: string) => {
    setTechStack(prev => prev.filter(t => t !== tech));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    toast.remove();

    if (!data.title.trim()) return toast.error('Title is required');
    if (data.description.trim().length < 20) return toast.error('Description must be at least 20 characters');
    if (techStack.length === 0) return toast.error('Add at least one technology');
    if (cover.length === 0) return toast.error('Cover image is required');

    const formData = new FormData();
    formData.append('title', data.title);
    formData.append('description', data.description);
    formData.append('repo_url', data.repo_url);
    formData.append('live_url', data.live_url);
    formData.append('tech_stack', JSON.stringify(techStack));
    formData.append('cover', cover[0]);

    toast.loading('Submitting project...');

    try {
      const response = await fetch('/api/projects/add', {
        method: 'POST',
        body: formData,
      });

      const result = await response.json();
      toast.dismiss();

      if (response.ok) {
        toast.success('Project submitted successfully!');
        router.push('/profile');
      } else {
        toast.error(result.error || 'Submission failed');
      }
    } catch {
      toast.dismiss();
      toast.error('Server error. Try again later.');
    }
  };

  return (
    <main className="p-5 md:p-10 min-h-screen bg-gradient-to-b from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 text-gray-800 dark:text-gray-200">
      {/* Header */}
      <section className="bg-white dark:bg-gray-800 py-4 px-6 rounded-xl shadow flex items-center gap-4 mb-8">
        <button onClick={() => router.back()} aria-label="Go back" className="text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300 transition-colors">
          <BiArrowBack size={24} />
        </button>
        <h1 className="text-2xl font-bold text-indigo-700 dark:text-indigo-300">Add New Project</h1>
      </section>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Info */}
        <section className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-md space-y-5">
          <h2 className="text-xl font-bold text-indigo-600 dark:text-indigo-400 border-b pb-2 border-indigo-100 dark:border-indigo-900">
            Project Details
          </h2>

          <div>
            <label className="block text-sm font-semibold mb-1" htmlFor="title">
              Project Title <span className="text-red-500">*</span>
            </label>
            <input
              id="title" name="title" type="text"
              value={data.title} onChange={handleInputChange}
              placeholder="e.g. Smart Attendance System"
              className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-4 py-2.5 bg-gray-50 dark:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold mb-1" htmlFor="description">
              Description <span className="text-red-500">*</span>
              <span className="text-gray-400 font-normal ml-2">(min 20 chars)</span>
            </label>
            <textarea
              id="description" name="description" rows={4}
              value={data.description} onChange={handleInputChange}
              placeholder="Briefly describe what your project does, what problem it solves, etc."
              className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-4 py-2.5 bg-gray-50 dark:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold mb-1" htmlFor="repo_url">
                <FaGithub className="inline mr-1" /> Repository URL
              </label>
              <input
                id="repo_url" name="repo_url" type="url"
                value={data.repo_url} onChange={handleInputChange}
                placeholder="https://github.com/you/project"
                className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-4 py-2.5 bg-gray-50 dark:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1" htmlFor="live_url">
                <FaExternalLinkAlt className="inline mr-1" /> Live Demo URL
              </label>
              <input
                id="live_url" name="live_url" type="url"
                value={data.live_url} onChange={handleInputChange}
                placeholder="https://myproject.vercel.app"
                className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-4 py-2.5 bg-gray-50 dark:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>
        </section>

        {/* Tech Stack */}
        <section className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-md space-y-4">
          <h2 className="text-xl font-bold text-indigo-600 dark:text-indigo-400 border-b pb-2 border-indigo-100 dark:border-indigo-900">
            <FaCode className="inline mr-2" /> Tech Stack <span className="text-red-500">*</span>
          </h2>

          <div className="flex gap-2">
            <input
              type="text"
              value={techInput}
              onChange={e => setTechInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addTech(); } }}
              placeholder="e.g. React, Node.js, MongoDB..."
              className="flex-1 border border-gray-300 dark:border-gray-600 rounded-lg px-4 py-2.5 bg-gray-50 dark:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              type="button" onClick={addTech}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-lg flex items-center gap-1 transition-colors"
            >
              <FaPlus size={12} /> Add
            </button>
          </div>

          {techStack.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {techStack.map(tech => (
                <span key={tech} className="flex items-center gap-1 bg-indigo-100 dark:bg-indigo-900 text-indigo-700 dark:text-indigo-300 px-3 py-1 rounded-full text-sm font-medium">
                  {tech}
                  <button type="button" onClick={() => removeTech(tech)} className="hover:text-red-500 transition-colors">
                    <BiX size={16} />
                  </button>
                </span>
              ))}
            </div>
          )}
        </section>

        {/* Cover Image */}
        <section className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-md space-y-4">
          <h2 className="text-xl font-bold text-indigo-600 dark:text-indigo-400 border-b pb-2 border-indigo-100 dark:border-indigo-900">
            Cover Image <span className="text-red-500">*</span>
          </h2>
          <DropZone
            className="cursor-pointer h-48 w-full border-2 border-dashed border-indigo-300 dark:border-indigo-700 rounded-xl flex justify-center items-center hover:border-indigo-500 transition-colors bg-indigo-50/30 dark:bg-indigo-900/10"
            group={false}
            maxFiles={1}
            filetype="img"
            files={cover}
            setFiles={setCover}
          />
          {cover.length > 0 && (
            <p className="text-sm text-green-600 dark:text-green-400">✓ {cover[0].name} selected</p>
          )}
        </section>

        {/* Submit */}
        <div className="flex gap-4">
          <button
            type="submit"
            className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 shadow-lg hover:shadow-indigo-500/30 transition-all"
          >
            <FaUpload /> Submit Project
          </button>
          <button
            type="button" onClick={() => router.back()}
            className="px-8 border-2 border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-400 font-bold py-3 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
          >
            Cancel
          </button>
        </div>
      </form>
    </main>
  );
}
