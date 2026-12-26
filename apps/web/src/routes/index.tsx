import { createFileRoute } from "@tanstack/react-router";
import { Pagina } from "../components/pagina";

export const Route = createFileRoute("/")({ component: Pagina });
