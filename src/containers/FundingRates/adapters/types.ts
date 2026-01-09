import type { AssetSummary, ProtocolMeta } from '../types'

export interface FundingRatesAdapter {
	protocol: ProtocolMeta
	intervalHours: number
	fetchRates: (assets: AssetSummary[]) => Promise<Record<string, number | null>>
}
