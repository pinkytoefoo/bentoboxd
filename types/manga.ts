const PublicationStatus = {
  Completed: "completed",
  Hiatus: "hiatus",
  Releasing: "releasing",
  Cancelled: "cancelled",
  Upcoming: "upcoming",
  Unknown: "unknown"
} as const;

type PublicationStatus = typeof PublicationStatus[keyof typeof PublicationStatus]; 
// Resulting Type: "PENDING" | "SHIPPED" | "DELIVERED" | "CANCELLED

export type Manga = {
  id: string
  title: string
  cover: string
  score?: number
  volumes?: number
  chapters?: number
  year?: number

  genres?: string[]
  status?: PublicationStatus
}

export type MangaDetails = Manga & {
  description?: string

  alternativeTitles?: string[]

  authors?: {
    id: number
    name: string
  }[]

  tags?: {
    id: number
    name: string
    description?: string
    rank?: number
    isGeneralSpoiler?: boolean
    isMediaSpoiler?: boolean
  }[]

  banner: string
}
