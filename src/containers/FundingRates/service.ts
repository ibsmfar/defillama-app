import type { AssetSummary, FundingRateColumn } from './types'
import type { FundingRatesAdapter } from './adapters/types'

export async function buildFundingRateColumns(
	assets: AssetSummary[],
	adapters: FundingRatesAdapter[]
): Promise<FundingRateColumn[]> {
	const results = await Promise.allSettled(
		adapters.map(async (adapter) => {
			const rates = await adapter.fetchRates(assets)
			return {
				protocol: adapter.protocol,
				rates,
				updatedAt: Date.now(),
				intervalHours: adapter.intervalHours,
				status: 'ok' as const
			}
		})
	)

	return results.map((result, index) => {
		if (result.status === 'fulfilled') {
			return result.value
		}

		const adapter = adapters[index]
		return {
			protocol: adapter.protocol,
			rates: {},
			updatedAt: Date.now(),
			intervalHours: adapter.intervalHours,
			status: 'error'
		}
	})
}
