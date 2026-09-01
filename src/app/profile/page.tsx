'use client';

import { useAppSelector } from '@/lib/hooks';
import { RootState } from '@/lib/store';
import { useRouter } from 'next/navigation';
import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import Student from './student';
import Institute from './institute';

const Profile = () => {
    const router = useRouter();
    const { student, institute } = useAppSelector((state: RootState) => state.auth);
    const searchParams = useSearchParams();
    const githubToken = searchParams.get('github_token');
    const [repos, setRepos] = useState<any[]>([]);

    useEffect(() => {
        if (!student.logged && !institute.logged) {
            router.replace('/');
        }
    }, [student.logged, institute.logged, router]);

    useEffect(() => {
        if (githubToken) {
            fetch('https://api.github.com/user/repos', {
                headers: { Authorization: `token ${githubToken}` },
            })
                .then(res => res.json())
                .then(data => setRepos(data));
        }
    }, [githubToken]);

    if (student.logged) {
        return (
            <div>
                <Student />
                {/* GitHub Integration */}
                {githubToken ? (
                    <div className="mt-8">
                        <h2 className="text-xl font-bold mb-4">Popular repositories</h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {repos.map((repo) => (
                                <div key={repo.id} className="border rounded-lg p-4 bg-gray-50 dark:bg-gray-900">
                                    <a href={repo.html_url} target="_blank" rel="noopener noreferrer" className="text-blue-600 font-semibold text-lg hover:underline">
                                        {repo.name}
                                    </a>
                                    <div className="text-sm text-gray-600 dark:text-gray-300 mb-2">{repo.description}</div>
                                    <div className="flex items-center gap-4 text-xs text-gray-500 mt-2">
                                        {repo.language && (
                                            <span className="flex items-center gap-1">
                                                <span className="w-3 h-3 rounded-full inline-block" style={{ backgroundColor: repo.language === 'JavaScript' ? '#f1e05a' : repo.language === 'Python' ? '#3572A5' : repo.language === 'TypeScript' ? '#3178c6' : repo.language === 'HTML' ? '#e34c26' : repo.language === 'CSS' ? '#563d7c' : '#ccc' }}></span>
                                                {repo.language}
                                            </span>
                                        )}
                                        <span className="flex items-center gap-1">★ {repo.stargazers_count}</span>
                                        <span className="flex items-center gap-1">⇅ {repo.forks_count}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                ) : (
                    <a
                        href={`https://github.com/login/oauth/authorize?client_id=${process.env.NEXT_PUBLIC_GITHUB_CLIENT_ID}&redirect_uri=${process.env.NEXT_PUBLIC_BASE_URL}/api/auth/github&scope=repo`}
                        className="inline-block mt-8 px-4 py-2 bg-black text-white rounded hover:bg-gray-800"
                    >
                        Connect GitHub
                    </a>
                )}
            </div>
        );
    }

    if (institute.logged) {
        return <Institute/>;
    }

    return null;
}

export default Profile;