/** @type {import('next').NextConfig} */
const nextConfig = {
    images: {
        remotePatterns: [
            { hostname: "utfs.io" },
            // Fotos de perfil do Google (clientes logados)
            { protocol: "https", hostname: "lh3.googleusercontent.com" }
        ]
    },
    experimental: {
        serverActions: {
            // Fotos de profissionais são enviadas junto com o formulário
            bodySizeLimit: "4mb"
        }
    }
};

export default nextConfig;
