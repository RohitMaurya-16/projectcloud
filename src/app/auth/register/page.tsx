'use client'
import { ChangeEvent, useState } from 'react';
import toast from 'react-hot-toast';
import { FaUser, FaEnvelope, FaUniversity, FaGraduationCap, FaLock, FaIdCard, FaPhone, FaUserEdit } from 'react-icons/fa';
import Link from 'next/link';

const Register = () => {
    const [formData, setFormData] = useState({
        name: '',
        username: '',
        phone: '',
        email: '',
        aishe: '',
        degree: '',
        password: '',
        rollNo: '',
        bio: '',
        type: 'student',
    });

    const handleChange = (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = event.target;
        setFormData((prevFormData) => ({ ...prevFormData, [name]: value }));
    };

    const handleBioChange = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
        setFormData((prevFormData) => ({ ...prevFormData, bio: event.target.value }));
    };

    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        toast.remove();

        const { name, email, aishe, degree, password, rollNo, type } = formData;

        if (name.length <= 3) return toast.error('Invalid Name Length');
        if (email.length <= 3) return toast.error('Invalid Email Length');
        if (aishe.length <= 3) return toast.error('Invalid AISHE Code');
        if (password.length <= 7) return toast.error('Password should be at least 8 characters long');
        if (type === 'student') {
            if (!degree) return toast.error('Degree is required');
            if (isNaN(Number(rollNo))) return toast.error('Invalid Roll Number');
        }

        toast.loading('Processing Request...');

        try {
            const response = await fetch('/api/auth/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData),
            });
            const result = await response.json();
            toast.dismiss();

            if (response.ok) {
                if (type === 'student') {
                    toast.success('Check your email for verification');
                } else {
                    toast.success('Check your email for verification\nContact Project Cloud for Institutional Verification');
                }
            } else {
                toast.error(result.error || 'An error occurred');
            }
        } catch {
            toast.dismiss();
            toast.error('Server Error. Please try again later');
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 text-gray-800 dark:text-gray-200 px-4">
            <div className="w-full max-w-4xl bg-white dark:bg-gray-900 rounded-2xl shadow-2xl flex flex-col md:flex-row overflow-hidden">
                {/* Illustration/Side Panel */}
                <div className="hidden md:flex flex-col justify-center items-center bg-gradient-to-b from-indigo-500 to-blue-400 dark:from-indigo-700 dark:to-blue-900 p-10 w-1/2">
                    <img src="/svg/register.svg" alt="Sign up" className="w-64 mb-6" />
                    <h2 className="text-3xl font-bold text-white mb-2">Welcome!</h2>
                    <p className="text-lg text-indigo-100 text-center">Join Project Cloud and be part of India&apos;s technical revolution.</p>
                </div>
                {/* Form Panel */}
                <div className="w-full md:w-1/2 p-8 md:p-12 flex flex-col justify-center">
                    <h2 className="text-3xl font-extrabold text-indigo-700 dark:text-indigo-300 mb-2 text-center">Create your account</h2>
                    <p className="text-center text-gray-500 dark:text-gray-400 mb-6">Sign up to access projects, workshops, and more!</p>
                    <form className="space-y-5" onSubmit={handleSubmit}>
                        <div className="grid grid-cols-1 gap-4">
                            <div className="relative">
                                <FaUser className="absolute left-3 top-3 text-indigo-400" />
                                <input id="name" name="name" type="text" required className="pl-10 py-2 rounded-lg border border-gray-300 w-full focus:ring-2 focus:ring-indigo-400 focus:outline-none" placeholder="Full Name" value={formData.name} onChange={handleChange} />
                            </div>
                            <div className="relative">
                                <FaUserEdit className="absolute left-3 top-3 text-indigo-400" />
                                <input id="username" name="username" type="text" required className="pl-10 py-2 rounded-lg border border-gray-300 w-full focus:ring-2 focus:ring-indigo-400 focus:outline-none" placeholder="Username" value={formData.username} onChange={handleChange} />
                            </div>
                            <div className="relative">
                                <FaPhone className="absolute left-3 top-3 text-indigo-400" />
                                <input id="phone" name="phone" type="tel" required className="pl-10 py-2 rounded-lg border border-gray-300 w-full focus:ring-2 focus:ring-indigo-400 focus:outline-none" placeholder="Phone Number" value={formData.phone} onChange={handleChange} />
                            </div>
                            <div className="relative">
                                <FaEnvelope className="absolute left-3 top-3 text-indigo-400" />
                                <input id="email" name="email" type="email" autoComplete="email" required className="pl-10 py-2 rounded-lg border border-gray-300 w-full focus:ring-2 focus:ring-indigo-400 focus:outline-none" placeholder="Email" value={formData.email} onChange={handleChange} />
                            </div>
                            <div className="relative">
                                <FaUniversity className="absolute left-3 top-3 text-indigo-400" />
                                <input id="aishe" name="aishe" type="text" required className="pl-10 py-2 rounded-lg border border-gray-300 w-full focus:ring-2 focus:ring-indigo-400 focus:outline-none" placeholder="AISHE Code of Institute" value={formData.aishe} onChange={handleChange} />
                            </div>
                            <div className="relative">
                                <textarea id="bio" name="bio" className="pl-10 py-2 rounded-lg border border-gray-300 w-full focus:ring-2 focus:ring-indigo-400 focus:outline-none min-h-[60px]" placeholder="Profile Bio (optional)" value={formData.bio} onChange={handleBioChange} />
                            </div>
                            {formData.type === 'student' && (
                                <>
                                    <div className="relative">
                                        <FaGraduationCap className="absolute left-3 top-3 text-indigo-400" />
                                        <select id="degree" name="degree" required className="pl-10 py-2 rounded-lg border border-gray-300 w-full focus:ring-2 focus:ring-indigo-400 focus:outline-none" value={formData.degree} onChange={handleChange}>
                                            <option value="">Select your degree</option>
                                            <option value="UG">Undergraduate</option>
                                            <option value="PG">Postgraduate</option>
                                            <option value="Diploma">Diploma</option>
                                            <option value="Doctorate">Doctorate</option>
                                        </select>
                                    </div>
                                    <div className="relative">
                                        <FaIdCard className="absolute left-3 top-3 text-indigo-400" />
                                        <input id="rollNo" name="rollNo" type="text" required className="pl-10 py-2 rounded-lg border border-gray-300 w-full focus:ring-2 focus:ring-indigo-400 focus:outline-none" placeholder="Your roll number" value={formData.rollNo} onChange={handleChange} />
                                    </div>
                                </>
                            )}
                            <div className="relative">
                                <FaLock className="absolute left-3 top-3 text-indigo-400" />
                                <input id="password" name="password" type="password" autoComplete="new-password" required className="pl-10 py-2 rounded-lg border border-gray-300 w-full focus:ring-2 focus:ring-indigo-400 focus:outline-none" placeholder="Password (Case Sensitive)" value={formData.password} onChange={handleChange} />
                            </div>
                        </div>
                        <div className="flex items-center justify-between mt-4">
                            <div className="flex items-center">
                                <input id="student" name="type" type="radio" value="student" checked={formData.type === 'student'} onChange={handleChange} className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300" />
                                <label htmlFor="student" className="ml-2 block text-sm text-gray-900 dark:text-gray-300">Student</label>
                            </div>
                            <div className="flex items-center">
                                <input id="institute" name="type" type="radio" value="institute" checked={formData.type === 'institute'} onChange={handleChange} className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300" />
                                <label htmlFor="institute" className="ml-2 block text-sm text-gray-900 dark:text-gray-300">Institute</label>
                            </div>
                        </div>
                        <button type="submit" className="w-full py-3 mt-6 bg-gradient-to-r from-indigo-500 to-blue-500 hover:from-indigo-600 hover:to-blue-600 text-white font-bold rounded-lg shadow-lg transition-all text-lg">Sign Up</button>
                    </form>
                    <p className="mt-6 text-center text-gray-500 dark:text-gray-400">Already have an account? <Link href="/auth/login" className="text-indigo-600 dark:text-indigo-300 font-semibold hover:underline">Login</Link></p>
                </div>
            </div>
        </div>
    );
};

export default Register;
