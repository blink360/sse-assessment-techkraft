import { useQuery } from "@tanstack/react-query";
import { getTickets } from "../../services/ticket.service";
import TicketCard from "./TicketCard";

const TicketList = () => {
    const {
        data: tickets = [],
        isLoading,
        isError,
        error,
    } = useQuery({
        queryKey: ["tickets"],
        queryFn: getTickets,
    });

    return (
        <section className="mt-14">
            <div className="mb-8">
                <h2 className="text-2xl font-bold">Ticket Tiers</h2>
            </div>

            {isLoading && (
                <p className="text-zinc-400">Loading tickets...</p>
            )}

            {isError && (
                <p className="text-red-400">
                    {error.message || "Failed to load tickets."}
                </p>
            )}

            {!isLoading && !isError && (
                <div className="grid gap-5 lg:grid-cols-3">
                    {tickets.map((ticket) => (
                        <TicketCard key={ticket.id} ticket={ticket} />
                    ))}
                </div>
            )}
        </section>
    );
};

export default TicketList;