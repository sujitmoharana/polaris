import { useMutation, useQuery } from "convex/react";
import { Id } from "../../../../../convex/_generated/dataModel";
import { api } from "../../../../../convex/_generated/api";

export const useCreateFile = ()=>{
      return useMutation(api.file.createFile)
}
export const useCreateFolder = ()=>{
      return useMutation(api.file.createFolder)
}
export const useRenameFile = ()=>{
      return useMutation(api.file.rename)
}
export const useDeleteFile = ()=>{
      return useMutation(api.file.deleteFile)
}

export const useFolderContains =({projectId,parentId,enabled = true}:{projectId:Id<"projects">,parentId?:Id<"files">,enabled?:boolean})=>{
      return useQuery(api.file.getFolderContents,enabled?{projectId:projectId,parentId:parentId}:"skip")
}

export const useFile =(fileId:Id<"files">|null)=>{
  return useQuery(api.file.getFile,fileId?{id:fileId}:"skip")
}

export const useFiles =(projectId:Id<"projects">|null)=>{
      return useQuery(api.file.getFiles,projectId?{projectId:projectId}:"skip")
    }

export const useFilePath =(fileId:Id<"files">|null)=>{
  return useQuery(api.file.getFilePath,fileId?{id:fileId}:"skip")
}
export const useUpadatefile = ()=>{
      return useMutation(api.file.updateFile)
}



