/** @type {import('next').NextConfig} */
const nextConfig = {
    outputFileTracingIncludes: {"/api/learn/python":["./content/courses/python.json"],"/api/courses":["./content/courses/python.json"],"/api/enroll-course":["./content/courses/python.json"],"/api/dashboard":["./content/courses/python.json"]},
    // Give the Next 16 development server a fresh manifest directory on Windows.
    distDir: process.env.NODE_ENV === "development" ? ".next-local" : ".next",
    images: {
        remotePatterns: [
            {
                protocol: 'https',
                hostname: 'firebasestorage.googleapis.com',
                port: '',
                pathname: '/**'
            },
            {
                protocol: 'https',
                hostname: 'placehold.co',
                port: '',
                pathname: '/**'
            },
            {
                protocol: 'https',
                hostname: 'source.unsplash.com',
                port: '',
                pathname: '/**'
            },
            {
                protocol: 'https',
                hostname: 'images.unsplash.com',
                port: '',
                pathname: '/**'
            },
            {
                protocol: 'https',
                hostname: 'aigurulab.tech',
                port: '',
                pathname: '/**'
            }
        ]
    },
    // Disable source maps in development to save memory
    productionBrowserSourceMaps: false,
    // Configure webpack to use less memory
    webpack: (config, { dev }) => {
        // Reduce memory footprint
        config.optimization = {
            ...config.optimization,
            removeAvailableModules: true,
            removeEmptyChunks: true,
            mergeDuplicateChunks: true,
            flagIncludedChunks: true,
        };

        return config;
    }
};

export default nextConfig;
