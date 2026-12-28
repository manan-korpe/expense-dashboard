import multer from "multer";

const storage = multer.memoryStorage();

export const upload = multer({
    storage,
    limits:{
        fileSize:2*1024*1024
    },
    fileFilter:(req,res,cb)=>{
        if(file.mimetype.startWith("image/")){
            cb(null,true);
        }else{
            cb(new Error("Only image are allowed"));
        }
    }
});
