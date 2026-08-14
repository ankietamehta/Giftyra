/**
 * Explains why there is nothing to show.
 *
 * The catalogue comes from the local API server in `server/`, which reads it
 * out of SQLite. When that server isn't running — or answers with an error —
 * this says exactly what to start, rather than inventing products to fill the
 * grid.
 *
 * Renders nothing while the API is answering, which is why both the shop and
 * the profile page can drop it in unconditionally.
 */
export default function DataSourceNotice({error}) {
    if (!error) return null;

    return (
        <div
            className="mx-auto mb-6 flex max-w-2xl items-start gap-3 rounded-2xl border
                       border-magenta/25 bg-white/70 px-4 py-3 text-left"
        >
            <span className="text-lg leading-none" aria-hidden="true">
                🧶
            </span>
            <div className="text-xs leading-relaxed text-maroon-muted">
                <p>
                    <strong className="font-bold text-maroon">
                        The API server isn't running.
                    </strong>{' '}
                    Start it with <code className="text-magenta">npm run dev</code>, which
                    launches the catalogue API on{' '}
                    <code className="text-magenta">localhost:3001</code> alongside Vite. First
                    time? Run <code className="text-magenta">npm install</code> and{' '}
                    <code className="text-magenta">npm run seed</code> in{' '}
                    <code className="text-magenta">server/</code> to create the database.
                </p>
                <p className="mt-1.5">
                    <code className="rounded bg-magenta/10 px-1 py-0.5 text-[11px] text-magenta">
                        {error}
                    </code>
                </p>
            </div>
        </div>
    );
}
