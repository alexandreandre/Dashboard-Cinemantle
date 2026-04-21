import {
  mockPlayersFunnel,
  mockPlayersOverview,
  mockPlayersRetention,
  mockPlayersSegments,
  mockPlayersStreaks,
} from "@/lib/mocks/players-mocks";
import type {
  PlayersFunnelData,
  PlayersOverviewData,
  PlayersRetentionData,
  PlayersSegmentsData,
  PlayersStreaksData,
} from "@/types/players-api";

export async function resolvePlayersOverview(): Promise<PlayersOverviewData> {
  return mockPlayersOverview();
}

export async function resolvePlayersRetention(): Promise<PlayersRetentionData> {
  return mockPlayersRetention();
}

export async function resolvePlayersStreaks(): Promise<PlayersStreaksData> {
  return mockPlayersStreaks();
}

export async function resolvePlayersFunnel(): Promise<PlayersFunnelData> {
  return mockPlayersFunnel();
}

export async function resolvePlayersSegments(): Promise<PlayersSegmentsData> {
  return mockPlayersSegments();
}
