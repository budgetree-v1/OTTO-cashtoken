
import StatusCard from '../transaction/statuscard'
import { BanknoteArrowDown, BanknoteArrowUp, CreditCard } from 'lucide-react'
import { GrTransaction } from 'react-icons/gr'

const AllCardComp = () => {
    return (
        <div className="flex  gap-4  overflow-x-auto w-full ">
            <StatusCard icon={<CreditCard className=' text-blue-600' size={30} />} label='Total Balance' value={50} type="icon" />

            <StatusCard icon={<BanknoteArrowUp className=' text-blue-600' size={30} />} label='Total Credit' value={50} type="icon" />

            <StatusCard icon={<BanknoteArrowDown className=' text-blue-600' size={30} />} label='Total Debit' value={50} type="icon" />

            <StatusCard icon={<GrTransaction className=' text-blue-600' size={30} />} label='Transaction' value={50} type="icon" />

        </div>
    )
}

export default AllCardComp