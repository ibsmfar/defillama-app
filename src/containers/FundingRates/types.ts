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

export type FundingRateInterval = '1h' | '8h'
export type FundingRateMap = Record<string, number | null>
export type FundingRatesByInterval = Record<FundingRateInterval, FundingRateMap>

export interface FundingRateColumn {
	protocol: ProtocolMeta
	rates: FundingRatesByInterval
	updatedAt: number
	status: 'ok' | 'stale' | 'error'
}
