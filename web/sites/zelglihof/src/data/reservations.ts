import {
	type ReservationInput,
	reservationSchema,
} from "@oliumbi/zelglihof-data/forms";
import { createReservationService } from "@oliumbi/zelglihof-data/reservation.service";
import { createServerFn } from "@tanstack/react-start";
import { database } from "../server/database.server";

export const createReservation = createServerFn({ method: "POST" })
	.validator(reservationSchema)
	.handler(({ data }) => reserveProduct(data));

function reserveProduct(input: ReservationInput) {
	const requestsEmail =
		process.env.ZELGLIHOF_REQUESTS_EMAIL ?? "hof@zelglihof-maegenwil.ch";
	return createReservationService(
		database,
		requestsEmail,
		process.env.MESSAGING_SENDER_EMAIL ?? requestsEmail,
	).reserve(input);
}
