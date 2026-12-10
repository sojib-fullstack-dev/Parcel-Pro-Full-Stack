import { IBranch } from "./branch.interface.js";
import { Branch } from "./branch.model.js";

const getAllBranches= async()=>{
   const branches= await Branch.find();
     return branches
}

const createBranch=async (payload:IBranch)=>{
   
  const existingBranch=await Branch.findOne({branchCode: payload.branchCode});
   
   if(existingBranch){
      const error = new Error(`Branch with code ${payload.branchCode} already exists`) as Error & {
        statusCode: number
      };
      error.statusCode = 409;
      throw error;
   }

     const branch=await Branch.create(payload)
      return branch
}

const getBranchById=async (id:string)=>{
  
    const branch = await Branch.findById(id)

    if(!branch){
      throw new Error (`Branch Id ${id} not Found`)
    }
    return branch
}



export const BranchService ={
       getAllBranches,
       createBranch,
       getBranchById,
}