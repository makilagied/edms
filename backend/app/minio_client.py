from minio import Minio
from minio.error import S3Error
from app.config import settings
import logging

logger = logging.getLogger(__name__)


class MinIOClient:
    def __init__(self):
        self.client = Minio(
            settings.minio_endpoint,
            access_key=settings.minio_access_key,
            secret_key=settings.minio_secret_key,
            secure=settings.minio_secure
        )
        self.bucket_name = settings.minio_bucket_name
        self._ensure_bucket_exists()
    
    def _ensure_bucket_exists(self):
        """Create bucket if it doesn't exist"""
        try:
            if not self.client.bucket_exists(self.bucket_name):
                self.client.make_bucket(self.bucket_name)
                logger.info(f"Created bucket: {self.bucket_name}")
        except S3Error as e:
            logger.error(f"Error ensuring bucket exists: {e}")
            raise
    
    def upload_file(self, file_path: str, object_name: str, content_type: str):
        """Upload a file to MinIO"""
        try:
            self.client.fput_object(
                self.bucket_name,
                object_name,
                file_path,
                content_type=content_type
            )
            logger.info(f"Uploaded {object_name} to bucket {self.bucket_name}")
            return True
        except S3Error as e:
            logger.error(f"Error uploading file: {e}")
            raise
    
    def upload_file_object(self, file_object, object_name: str, length: int, content_type: str):
        """Upload a file object to MinIO"""
        try:
            self.client.put_object(
                self.bucket_name,
                object_name,
                file_object,
                length=length,
                content_type=content_type
            )
            logger.info(f"Uploaded {object_name} to bucket {self.bucket_name}")
            return True
        except S3Error as e:
            logger.error(f"Error uploading file object: {e}")
            raise
    
    def download_file(self, object_name: str, file_path: str):
        """Download a file from MinIO"""
        try:
            self.client.fget_object(self.bucket_name, object_name, file_path)
            logger.info(f"Downloaded {object_name} from bucket {self.bucket_name}")
            return True
        except S3Error as e:
            logger.error(f"Error downloading file: {e}")
            raise
    
    def get_file_object(self, object_name: str, bucket_name: str = None):
        """Get a file object from MinIO"""
        try:
            bucket = bucket_name or self.bucket_name
            response = self.client.get_object(bucket, object_name)
            return response
        except S3Error as e:
            logger.error(f"Error getting file object: {e}")
            raise
    
    def delete_file(self, object_name: str, bucket_name: str = None):
        """Delete a file from MinIO"""
        try:
            bucket = bucket_name or self.bucket_name
            self.client.remove_object(bucket, object_name)
            logger.info(f"Deleted {object_name} from bucket {bucket}")
            return True
        except S3Error as e:
            logger.error(f"Error deleting file: {e}")
            raise
    
    def file_exists(self, object_name: str, bucket_name: str = None) -> bool:
        """Check if a file exists in MinIO"""
        try:
            bucket = bucket_name or self.bucket_name
            self.client.stat_object(bucket, object_name)
            return True
        except S3Error:
            return False
    
    def list_files(self, prefix: str = "", bucket_name: str = None):
        """List files in the bucket"""
        try:
            bucket = bucket_name or self.bucket_name
            objects = self.client.list_objects(
                bucket,
                prefix=prefix,
                recursive=True
            )
            return [obj.object_name for obj in objects]
        except S3Error as e:
            logger.error(f"Error listing files: {e}")
            raise
    
    def get_file_info(self, object_name: str):
        """Get file information"""
        try:
            stat = self.client.stat_object(self.bucket_name, object_name)
            return {
                "size": stat.size,
                "content_type": stat.content_type,
                "last_modified": stat.last_modified,
                "etag": stat.etag
            }
        except S3Error as e:
            logger.error(f"Error getting file info: {e}")
            raise
    
    def get_presigned_url(self, object_name: str, expires_seconds: int = 3600, bucket_name: str = None):
        """Generate a presigned URL for temporary access"""
        try:
            from datetime import timedelta
            bucket = bucket_name or self.bucket_name
            url = self.client.presigned_get_object(
                bucket,
                object_name,
                expires=timedelta(seconds=expires_seconds)
            )
            return url
        except S3Error as e:
            logger.error(f"Error generating presigned URL: {e}")
            raise


# Global MinIO client instance
minio_client = MinIOClient()

