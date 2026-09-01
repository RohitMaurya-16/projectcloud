import React from "react";
import NoProjectFound from "./no-project-found";
import Image from "next/image";
import { FaGithub, FaExternalLinkAlt, FaEye, FaCalendarAlt, FaUser } from "react-icons/fa";
import { format } from "date-fns";
import { createClient } from "@/utils/supabase/server";

interface Profile {
  full_name: string;
  avatar_url: string | null;
}

interface Project {
  id: string;
  user_id: string;
  title: string;
  description: string;
  tech_stack: string[];
  repo_url: string | null;
  live_url: string | null;
  thumbnail_url: string | null;
  view_count: number;
  created_at: string;
  profiles: Profile | null;
}

interface Props {
  params: { id: string };
}

const Project = async ({ params }: Props) => {
  const supabase = await createClient();

  // Fetch project directly from Supabase — no HTTP round-trip needed in Server Components
  const { data: project, error } = await supabase
    .from("projects")
    .select(`
      id, user_id, title, description, tech_stack,
      repo_url, live_url, thumbnail_url, view_count, created_at,
      profiles:user_id ( full_name, avatar_url )
    `)
    .eq("id", params.id)
    .single<Project>();

  if (error || !project) {
    return <NoProjectFound />;
  }

  // Record a view in profile_views (fire-and-forget)
  const { data: { user } } = await supabase.auth.getUser();
  supabase
    .from("profile_views")
    .insert({ project_id: project.id, viewer_id: user?.id ?? null })
    .then(() => {});

  const ownerName = project.profiles?.full_name || "Unknown Author";

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-200 py-10">
      <div className="max-w-5xl mx-auto px-5 md:px-8 space-y-8">

        {/* ── Hero Card ── */}
        <section className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg overflow-hidden">
          {/* Thumbnail */}
          <div className="relative w-full h-64 md:h-80 bg-indigo-50 dark:bg-gray-700">
            <Image
              src={project.thumbnail_url || "/images/placeholder.png"}
              alt={project.title}
              fill
              className="object-cover"
              unoptimized={!project.thumbnail_url}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
            {/* Floating stat badges */}
            <div className="absolute bottom-4 left-4 flex gap-3 flex-wrap">
              <span className="flex items-center gap-1.5 bg-black/50 backdrop-blur text-white text-sm px-3 py-1.5 rounded-full">
                <FaEye /> {project.view_count} views
              </span>
              <span className="flex items-center gap-1.5 bg-black/50 backdrop-blur text-white text-sm px-3 py-1.5 rounded-full">
                <FaCalendarAlt /> {format(new Date(project.created_at), "dd MMM yyyy")}
              </span>
            </div>
          </div>

          <div className="p-6 md:p-8 space-y-5">
            {/* Title */}
            <h1 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white">
              {project.title}
            </h1>

            {/* Author */}
            <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
              <FaUser className="text-indigo-500" />
              <span className="font-medium">{ownerName}</span>
            </div>

            {/* Description */}
            <p className="text-lg text-gray-700 dark:text-gray-300 leading-relaxed">
              {project.description}
            </p>

            {/* Tech Stack */}
            {project.tech_stack?.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {project.tech_stack.map((tech) => (
                  <span
                    key={tech}
                    className="bg-indigo-100 dark:bg-indigo-900 text-indigo-700 dark:text-indigo-300 px-3 py-1 rounded-full text-sm font-medium"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            )}

            {/* Links */}
            <div className="flex flex-wrap gap-3 pt-2">
              {project.repo_url && (
                <a
                  href={project.repo_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 bg-gray-900 hover:bg-gray-700 text-white px-5 py-2.5 rounded-lg font-medium transition-colors shadow"
                >
                  <FaGithub size={18} /> View Repository
                </a>
              )}
              {project.live_url && (
                <a
                  href={project.live_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-lg font-medium transition-colors shadow"
                >
                  <FaExternalLinkAlt size={16} /> Live Demo
                </a>
              )}
              {!project.repo_url && !project.live_url && (
                <p className="text-sm text-gray-400 italic">No links provided</p>
              )}
            </div>
          </div>
        </section>

        {/* ── Details Card ── */}
        <section className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-6 md:p-8">
          <h2 className="text-2xl font-bold mb-4 text-indigo-700 dark:text-indigo-300">
            About this Project
          </h2>
          <div className="grid sm:grid-cols-2 gap-4 text-sm">
            <div className="bg-gray-50 dark:bg-gray-700 rounded-xl p-4">
              <p className="text-gray-500 dark:text-gray-400 mb-1">Author</p>
              <p className="font-semibold">{ownerName}</p>
            </div>
            <div className="bg-gray-50 dark:bg-gray-700 rounded-xl p-4">
              <p className="text-gray-500 dark:text-gray-400 mb-1">Posted on</p>
              <p className="font-semibold">{format(new Date(project.created_at), "dd MMMM yyyy")}</p>
            </div>
            <div className="bg-gray-50 dark:bg-gray-700 rounded-xl p-4">
              <p className="text-gray-500 dark:text-gray-400 mb-1">Total Views</p>
              <p className="font-semibold">{project.view_count}</p>
            </div>
            <div className="bg-gray-50 dark:bg-gray-700 rounded-xl p-4">
              <p className="text-gray-500 dark:text-gray-400 mb-1">Technologies</p>
              <p className="font-semibold">{project.tech_stack?.join(", ") || "—"}</p>
            </div>
          </div>
        </section>

      </div>
    </div>
  );
};

export default Project;
