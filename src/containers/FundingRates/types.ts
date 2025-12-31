export type ExchangeId = string
export type AssetId = string

export interface ExchangeSummary {
	id: ExchangeId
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

export interface FundingRateRow {
	asset: AssetSummary
	rates: Record<ExchangeId, string | null>
}
