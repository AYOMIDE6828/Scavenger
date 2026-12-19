import { useMutation, useQueryClient } from '@tanstack/react-query'

import { ScavengerClient } from '@/api/client'
import { useContract } from '@/context/ContractContext'
import { useWallet } from '@/context/WalletContext'
import { useToast } from '@/hooks/useToast'
import { useTransactionStatus } from '@/hooks/useTransactionStatus'
import { invalidateKeys, invalidationPlan } from '@/lib/cacheInvalidation'
import { networkConfig } from '@/lib/stellar'

export function useConfirmWaste() {
  const { address } = useWallet()
  const { config } = useContract()
  const queryClient = useQueryClient()
  const toast = useToast()
  const transactionStatus = useTransactionStatus()

  return useMutation({
    mutationFn: async (wasteId: bigint) => {
      if (!address) throw new Error('Wallet not connected.')
      transactionStatus.setPending(wasteId.toString())
      const client = new ScavengerClient({
        rpcUrl: config.rpcUrl,
        networkPassphrase: networkConfig.networkPassphrase,
        contractId: config.contractId
      })
      await client.confirmWasteDetails(wasteId, address, address)
      return wasteId
    },
    onSuccess: (wasteId) => {
      invalidateKeys(queryClient, invalidationPlan.confirmWaste(wasteId.toString()))
      transactionStatus.setSuccess(wasteId.toString())
      toast.success(`Waste #${wasteId} confirmed successfully.`)
    },
    onError: (error) => {
      transactionStatus.setFailed(error)
      toast.error(error)
    }
  })
}
