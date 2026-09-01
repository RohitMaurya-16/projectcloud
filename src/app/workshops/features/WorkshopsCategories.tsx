'use client';

import React, { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { FaCalendarAlt, FaExternalLinkAlt, FaBuilding, FaClock } from 'react-icons/fa';
import Image from 'next/image';

interface Workshop {
  id: string;
  title: string;
  description: string;
  category: string;
  date: string;
  link: string;
  author: string;
  isExpired?: boolean;
  cover?: string | null;
}

const WorkshopsCategories = () => {
  const [workshops, setWorkshops] = useState<Workshop[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchWorkshops = async () => {
      try {
        const res = await fetch('/api/workshops?limit=6');
        if (res.ok) {
          const { workshops } = await res.json();
          setWorkshops(workshops || []);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchWorkshops();
  }, []);

  return (
    <div className="container mx-auto p-4 max-w-7xl space-y-8">
      <header className="flex justify-between items-center border-b border-gray-200 dark:border-gray-700 pb-4">
        <div>
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Upcoming & Featured Workshops</h2>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Discover seminars, tech workshops, and educational events hosted by institutes.</p>
        </div>
      </header>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : workshops.length === 0 ? (
        <div className="bg-white dark:bg-gray-800 rounded-xl p-8 text-center shadow-md">
          <h3 className="text-xl font-bold text-indigo-600 dark:text-indigo-400 mb-2">No Workshops Available Yet</h3>
          <p className="text-gray-600 dark:text-gray-400">Institutes can post new workshops and events from their dashboard.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {workshops.map((ws) => {
            const isExpired = ws.isExpired || (ws.date && new Date(ws.date) < new Date());

            return (
              <div
                key={ws.id}
                className={`bg-white dark:bg-gray-800 rounded-xl overflow-hidden shadow-lg hover:shadow-xl transition-all duration-300 flex flex-col relative ${
                  isExpired ? 'opacity-75 grayscale-[0.2]' : ''
                }`}
              >
                <div className="relative h-44 bg-indigo-100 dark:bg-gray-700 flex items-center justify-center p-4">
                  <Image
                    src="/svg/seminar.svg"
                    alt={ws.title}
                    width={200}
                    height={150}
                    className="object-contain max-h-36"
                  />
                  <div className="absolute top-3 right-3 flex items-center gap-1.5">
                    <span className="bg-indigo-600 text-white text-xs px-2.5 py-1 rounded-full uppercase tracking-wider font-semibold">
                      {ws.category}
                    </span>
                    {isExpired && (
                      <span className="bg-red-600 text-white text-xs px-2.5 py-1 rounded-full uppercase tracking-wider font-bold shadow-md">
                        Expired
                      </span>
                    )}
                  </div>
                </div>

                <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white line-clamp-1 mb-2">{ws.title}</h3>
                    <p className="text-gray-600 dark:text-gray-300 text-sm line-clamp-3 leading-relaxed">{ws.description}</p>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-gray-100 dark:border-gray-700">
                    <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                      <FaBuilding className="text-indigo-500" />
                      <span className="font-medium">{ws.author}</span>
                    </div>
                    {ws.date && (
                      <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                        <FaCalendarAlt className={isExpired ? "text-red-500" : "text-indigo-500"} />
                        <span className={isExpired ? "line-through text-red-500 font-medium" : ""}>
                          {format(new Date(ws.date), 'dd MMM yyyy, p')}
                        </span>
                      </div>
                    )}
                  </div>

                  {isExpired ? (
                    <div className="flex items-center justify-center gap-2 bg-gray-200 dark:bg-gray-700 text-gray-500 dark:text-gray-400 font-semibold py-2.5 rounded-lg text-sm cursor-not-allowed">
                      <FaClock size={12} /> Event Completed (Link Expired)
                    </div>
                  ) : ws.link ? (
                    <a
                      href={ws.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2.5 rounded-lg text-sm transition-colors shadow-md hover:shadow-indigo-500/20"
                    >
                      <FaExternalLinkAlt size={12} /> Register / View Details
                    </a>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default WorkshopsCategories;
