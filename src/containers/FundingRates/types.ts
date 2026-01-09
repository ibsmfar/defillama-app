export type ProtocolId = string
export type AssetId = string

export interface ProtocolMeta {
	id: ProtocolId
	name: string
	logo?: string | null
	slug?: string | null
}

export interface AssetSummary {
	id: AssetId
	symbol: string
	name: string
	logo?: string | null
}

export interface FundingRateColumn {
	protocol: ProtocolMeta
	rates: Record<string, number | null>
	updatedAt: number
	intervalHours: number
	status: 'ok' | 'stale' | 'error'
}
