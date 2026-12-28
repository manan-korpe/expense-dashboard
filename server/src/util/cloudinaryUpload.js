import cloudinary from "../lib/cloudinary.js";

export const uploadToCloudinary = (buffer) => {
    return new Promise((resolve, reject) => {

        const stream = cloudinary.uploader.upload_stream(
            {
                folder: "expense-tracker/bills",
                resource_type: "image"
            },
            (error, result) => {
                if (error) return reject(error);

                resolve(result);
            }
        );

        stream.end(buffer);
    });
};
