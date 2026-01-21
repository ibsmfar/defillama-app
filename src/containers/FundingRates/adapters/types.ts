import type { AssetSummary, FundingRatesByInterval, ProtocolMeta } from '../types'

export interface FundingRatesAdapter {
	protocol: ProtocolMeta
	fetchRates: (assets: AssetSummary[]) => Promise<FundingRatesByInterval>
}
