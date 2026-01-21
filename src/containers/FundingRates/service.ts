import type { AssetSummary, FundingRateColumn, FundingRatesByInterval } from './types'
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
				status: 'ok' as const
			}
		})
	)

	return results.map((result, index) => {
		if (result.status === 'fulfilled') {
			return result.value
		}

		const adapter = adapters[index]
		const emptyRates: FundingRatesByInterval = {
			'1h': {},
			'8h': {}
		}

		return {
			protocol: adapter.protocol,
			rates: emptyRates,
			updatedAt: Date.now(),
			status: 'error'
		}
	})
}
