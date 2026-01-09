import type { NextApiRequest, NextApiResponse } from 'next'
import { createMockAdapter } from '~/containers/FundingRates/adapters/mock'
import { buildFundingRateColumns } from '~/containers/FundingRates/service'
import { fetchAssetsFromPerps, fetchPerpsExchanges } from '~/containers/FundingRates/queries'
import type { AssetSummary, FundingRateColumn } from '~/containers/FundingRates/types'

type FundingRatesResponse = {
	assets: AssetSummary[]
	columns: FundingRateColumn[]
	meta: {
		generatedAt: number
		status: 'empty' | 'partial' | 'ok'
	}
}

export default async function handler(req: NextApiRequest, res: NextApiResponse<FundingRatesResponse | { error: string }>) {
	if (req.method !== 'GET') {
		return res.status(405).json({ error: 'Method not allowed' })
	}

	const [protocols, assets] = await Promise.all([fetchPerpsExchanges(8), fetchAssetsFromPerps(20)])
	const adapters = protocols.map((protocol) => createMockAdapter(protocol))
	const columns = await buildFundingRateColumns(assets, adapters)

	return res.status(200).json({
		assets,
		columns,
		meta: {
			generatedAt: Date.now(),
			status: columns.length > 0 ? 'ok' : 'empty'
		}
	})
}
