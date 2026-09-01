'use client';

import { useSelector, useDispatch } from "react-redux";
import { RootState } from "@/lib/store";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { format } from "date-fns";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { instituteLogout } from "@/lib/feature/auth/authSlice";
import Link from "next/link";
import { FaPlus, FaCalendarAlt, FaExternalLinkAlt, FaBuilding, FaSignOutAlt, FaChartBar } from "react-icons/fa";
import { createClient } from "@/utils/supabase/client";

interface Workshop {
  id: string;
  title: string;
  description: string;
  category: string;
  date: string;
  link: string;
  created_at: string;
}

const Institute = () => {
  const router = useRouter();
  const dispatch = useDispatch();
  const { name, aishe } = useSelector((state: RootState) => state.auth.institute.details);

  const [workshopList, setWorkshopList] = useState<Workshop[]>([]);
  const [workshopsLoading, setWorkshopsLoading] = useState(true);
  const [workshopCount, setWorkshopCount] = useState<number>(0);
  const [showLogoutConfirmation, setShowLogoutConfirmation] = useState(false);

  useEffect(() => {
    const fetchInstituteData = async () => {
      setWorkshopsLoading(true);
      try {
        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();

        if (user) {
          // Fetch workshops/events posted by this institute
          const res = await fetch(`/api/workshops?id=${user.id}`);
          if (res.ok) {
            const { workshops } = await res.json();
            setWorkshopList(workshops || []);
            setWorkshopCount(workshops?.length || 0);
          }
        }
      } catch (err) {
        console.error("Error fetching institute data:", err);
      } finally {
        setWorkshopsLoading(false);
      }
    };

    fetchInstituteData();
  }, []);

  const handleLogout = async () => {
    toast.loading('Logging Out...');
    const response = await fetch('/api/auth/logout', { method: 'POST' });
    toast.dismiss();

    if (response.ok) {
      router.replace('/');
      toast.success("Logged Out");
      dispatch(instituteLogout());
    } else {
      toast.error("Error signing out");
    }
  };

  const LogoutConfirmationModal = () => (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex justify-center items-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-xl max-w-sm w-full space-y-4">
        <h2 className="text-2xl font-bold text-gray-800 dark:text-white">Confirm Logout</h2>
        <p className="text-gray-600 dark:text-gray-300">Are you sure you want to log out of your institute account?</p>
        <div className="flex justify-end gap-3 pt-2">
          <button
            onClick={() => setShowLogoutConfirmation(false)}
            className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 rounded-lg hover:bg-gray-300 transition"
          >
            Cancel
          </button>
          <button
            onClick={() => {
              setShowLogoutConfirmation(false);
              handleLogout();
            }}
            className="px-4 py-2 bg-red-600 text-white font-semibold rounded-lg hover:bg-red-700 transition"
          >
            Logout
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <main className="min-h-screen p-6 md:p-10 bg-gradient-to-b from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 text-gray-800 dark:text-gray-200 space-y-8">
      {showLogoutConfirmation && <LogoutConfirmationModal />}

      {/* ── Institute Profile Header ── */}
      <section className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-6 md:p-8 flex flex-col md:flex-row justify-between items-center gap-6">
        <div className="flex items-center gap-4 text-center md:text-left">
          <div className="w-16 h-16 rounded-2xl bg-indigo-600 text-white flex items-center justify-center text-3xl font-bold shadow-md">
            <FaBuilding />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">{name || "University / Institute"}</h1>
            {aishe && (
              <p className="text-sm text-indigo-600 dark:text-indigo-400 font-semibold mt-1">
                AISHE Code: {aishe}
              </p>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap gap-3 w-full md:w-auto">
          <Link
            href="/profile/add"
            className="flex-1 md:flex-none flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-3 rounded-xl font-bold shadow-md hover:shadow-indigo-500/30 transition-all"
          >
            <FaPlus /> Add New Workshop
          </Link>
          <Link
            href="/profile/account"
            className="flex-1 md:flex-none flex items-center justify-center gap-2 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-800 dark:text-gray-200 px-5 py-3 rounded-xl font-semibold transition"
          >
            Account Settings
          </Link>
          <button
            onClick={() => setShowLogoutConfirmation(true)}
            className="flex items-center justify-center gap-2 bg-red-100 dark:bg-red-900/40 hover:bg-red-200 dark:hover:bg-red-900/60 text-red-600 dark:text-red-300 px-4 py-3 rounded-xl font-semibold transition"
          >
            <FaSignOutAlt />
          </button>
        </div>
      </section>

      {/* ── Overview Statistics ── */}
      <section className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-md flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-indigo-100 dark:bg-indigo-900/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center text-2xl">
            <FaCalendarAlt />
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-500 dark:text-gray-400">Total Workshops Posted</p>
            <p className="text-3xl font-bold text-gray-900 dark:text-white">{workshopCount}</p>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-md flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-purple-100 dark:bg-purple-900/50 text-purple-600 dark:text-purple-400 flex items-center justify-center text-2xl">
            <FaChartBar />
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-500 dark:text-gray-400">Status</p>
            <p className="text-xl font-bold text-green-600 dark:text-green-400">Verified Institute</p>
          </div>
        </div>
      </section>

      {/* ── Workshops / Events Section ── */}
      <section className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-6 md:p-8 space-y-6">
        <div className="flex justify-between items-center border-b border-gray-100 dark:border-gray-700 pb-4">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Your Published Workshops & Events</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">Manage seminars and workshops created by your institution.</p>
          </div>
          <Link
            href="/profile/add"
            className="hidden sm:flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-semibold hover:underline"
          >
            <FaPlus size={12} /> Post Workshop
          </Link>
        </div>

        {workshopsLoading ? (
          <div className="flex justify-center py-12">
            <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : workshopList.length === 0 ? (
          <div className="text-center py-12 space-y-4">
            <div className="w-16 h-16 bg-indigo-50 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto text-indigo-500 text-2xl">
              <FaCalendarAlt />
            </div>
            <h3 className="text-xl font-bold text-gray-800 dark:text-gray-200">No Workshops Created Yet</h3>
            <p className="text-gray-500 dark:text-gray-400 max-w-md mx-auto">
              Start engaging students by posting tech workshops, webinars, or academic seminars.
            </p>
            <Link
              href="/profile/add"
              className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-xl font-bold shadow-md transition-colors"
            >
              <FaPlus /> Create Your First Workshop
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {workshopList.map((ws) => (
              <motion.article
                key={ws.id}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-5 border border-gray-200 dark:border-gray-600 flex flex-col justify-between space-y-4 shadow-sm hover:shadow-md transition-all"
              >
                <div>
                  <span className="inline-block bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 text-xs px-2.5 py-1 rounded-full font-bold uppercase tracking-wider mb-2">
                    {ws.category || 'Workshop'}
                  </span>
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white line-clamp-1 mb-2">{ws.title}</h3>
                  <p className="text-gray-600 dark:text-gray-300 text-sm line-clamp-3 leading-relaxed">{ws.description}</p>
                </div>

                <div className="space-y-3 pt-3 border-t border-gray-200 dark:border-gray-600 text-xs text-gray-500 dark:text-gray-400">
                  {ws.date && (
                    <div className="flex items-center gap-2">
                      <FaCalendarAlt className="text-indigo-500" />
                      <span>{format(new Date(ws.date), 'dd MMM yyyy, p')}</span>
                    </div>
                  )}
                  {ws.link && (
                    <a
                      href={ws.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 rounded-lg text-sm transition-colors mt-2"
                    >
                      <FaExternalLinkAlt size={12} /> Event Link
                    </a>
                  )}
                </div>
              </motion.article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
};

export default Institute;