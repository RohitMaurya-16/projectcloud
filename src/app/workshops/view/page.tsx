'use client';

import React, { useState, useEffect, ChangeEvent } from 'react';
import { BiArrowBack, BiSearch } from 'react-icons/bi';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import Loader from '@/components/loader';
import { format } from 'date-fns';

interface Workshop {
  id: string;
  title: string;
  description: string;
  category: string;
  date: string;
  link: string;
  author: string;
  isExpired?: boolean;
}

const View: React.FC = () => {
  const router = useRouter();
  const [workshops, setWorkshops] = useState<Workshop[]>([]);
  const [filteredWorkshops, setFilteredWorkshops] = useState<Workshop[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchWorkshops = async () => {
      setIsLoading(true);
      try {
        const response = await fetch(`/api/workshops`);
        if (response.ok) {
          const { workshops } = await response.json();
          setWorkshops(workshops || []);
          setFilteredWorkshops(workshops || []);
        }
      } catch (error) {
        console.error(error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchWorkshops();
  }, []);

  const handleSearch = (e: ChangeEvent<HTMLInputElement>) => {
    const term = e.target.value.toLowerCase();
    setSearchTerm(term);
    const filtered = workshops.filter(workshop =>
      workshop.title.toLowerCase().includes(term) ||
      workshop.description.toLowerCase().includes(term) ||
      workshop.category.toLowerCase().includes(term)
    );
    setFilteredWorkshops(filtered);
  };

  if (isLoading) {
    return <Loader />;
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className='px-6 md:px-12 py-8 bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-200 min-h-screen'
    >
      <motion.section
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.1 }}
        className="bg-white dark:bg-gray-800 py-4 px-6 rounded-xl shadow relative mb-6 flex items-center justify-center"
      >
        <button
          className='absolute left-4 text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white transition-colors'
          onClick={() => router.back()}
          aria-label="Go back"
        >
          <BiArrowBack size={25} />
        </button>
        <h1 className="text-2xl font-bold">All Workshops & Events</h1>
      </motion.section>

      <motion.section
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.2 }}
        className="mb-8 flex justify-center"
      >
        <div className="relative w-full md:w-2/3 lg:w-1/2">
          <input
            type="text"
            className="w-full h-14 border-2 border-indigo-300 dark:border-indigo-700 rounded-full text-lg p-4 pr-12 focus:outline-none focus:border-indigo-500 bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
            placeholder="Search by title, description, or category..."
            value={searchTerm}
            onChange={handleSearch}
          />
          <BiSearch className="absolute right-4 top-1/2 transform -translate-y-1/2 text-indigo-500 text-2xl" />
        </div>
      </motion.section>

      <AnimatePresence>
        <motion.section
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="grid md:grid-cols-2 gap-6 max-w-6xl mx-auto"
        >
          {filteredWorkshops.map((workshop) => {
            const isExpired = workshop.isExpired || (workshop.date && new Date(workshop.date) < new Date());

            return (
              <motion.article
                key={workshop.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className={`bg-white dark:bg-gray-800 p-6 rounded-xl shadow-md border border-gray-200 dark:border-gray-700 flex flex-col justify-between space-y-4 ${
                  isExpired ? 'opacity-75' : ''
                }`}
              >
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <span className="bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 text-xs px-2.5 py-1 rounded-full uppercase font-bold tracking-wider">
                      {workshop.category}
                    </span>
                    {isExpired && (
                      <span className="bg-red-600 text-white text-xs px-2.5 py-1 rounded-full uppercase font-bold">
                        Expired
                      </span>
                    )}
                  </div>
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">{workshop.title}</h2>
                  <p className="text-gray-600 dark:text-gray-300 text-sm leading-relaxed mb-4">{workshop.description}</p>
                </div>

                <div className="pt-4 border-t border-gray-100 dark:border-gray-700 space-y-3">
                  {workshop.date && (
                    <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">
                      Date: <span className={isExpired ? "text-red-500 line-through" : "text-gray-800 dark:text-gray-200"}>{format(new Date(workshop.date), 'dd MMM yyyy, p')}</span>
                    </p>
                  )}

                  {isExpired ? (
                    <div className="w-full bg-gray-200 dark:bg-gray-700 text-gray-500 dark:text-gray-400 font-semibold py-2.5 rounded-lg text-sm text-center cursor-not-allowed">
                      Event Ended (Link Expired)
                    </div>
                  ) : workshop.link ? (
                    <a
                      href={workshop.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2.5 rounded-lg text-sm text-center transition-colors shadow"
                    >
                      Go to Workshop
                    </a>
                  ) : null}
                </div>
              </motion.article>
            );
          })}
        </motion.section>
      </AnimatePresence>
    </motion.div>
  );
};

export default View;
