
const HeroBanner = () => {
    return (
        <section className="relative isolate overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950">
            <div
                className="absolute inset-0 -z-20 bg-cover bg-center"
                style={{
                    backgroundImage:
                        "url('https://www.eventmx.com/media/ck_uploads/Summit7303e8ab2b/2024/07/10/417923416_667243828958269_2112892777063797417_n.jpg')",
                }}
            />

            <div className="absolute inset-0 -z-10 bg-gradient-to-r from-black via-black/80 to-black/30" />
            <div className="max-w-2xl p-8 md:p-12">
                <p className="mb-4 text-sm font-semibold tracking-[0.25em] text-violet-300">
                    SAJJAN RAJ VAIDYA · LIVE IN NEPAL
                </p>

                <h1 className="text-4xl font-bold leading-tight text-white md:text-6xl">
                    EKAADESHMAA
                    <br />
                    <span className="text-violet-300">Nepal Tour.</span>
                </h1>

                <p className="mt-5 max-w-lg text-base leading-relaxed text-zinc-300 md:text-lg">
                    An unforgettable musical journey across Nepal.
                    Experience Sajjan Raj Vaidya and his band live,
                    celebrating the music that brings us together.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3 text-sm text-zinc-300">
                    <span className="rounded-full border border-white/20 bg-white/10 px-4 py-2 backdrop-blur-sm">
                        <span className="mr-2">📍</span>
                        Kathmandu, Nepal
                    </span>
                </div>
            </div>
        </section>
    );
};

export default HeroBanner;
