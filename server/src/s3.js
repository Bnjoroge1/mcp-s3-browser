import {
  GetObjectCommand,
  HeadObjectCommand,
  ListBucketsCommand,
  ListObjectsV2Command,
  S3Client
} from '@aws-sdk/client-s3';

function toSafeNumber(value, fallback) {
  return Number.isFinite(value) ? value : fallback;
}

export function createClient(connection) {
  const isHttp = connection.endpoint?.startsWith('http://');
  if (isHttp && !connection.allowInsecure) {
    throw new Error(
      'Refusing insecure http:// endpoint without allowInsecure=true. Set allowInsecure for local Garage/SeaweedFS test environments.'
    );
  }

  return new S3Client({
    endpoint: connection.endpoint,
    region: connection.region,
    forcePathStyle: connection.forcePathStyle,
    credentials:
      connection.accessKeyId && connection.secretAccessKey
        ? {
            accessKeyId: connection.accessKeyId,
            secretAccessKey: connection.secretAccessKey,
            sessionToken: connection.sessionToken
          }
        : undefined
  });
}

export async function listBuckets(client) {
  const response = await client.send(new ListBucketsCommand({}));
  return (response.Buckets ?? []).map(bucket => ({
    name: bucket.Name ?? '',
    creationDate: bucket.CreationDate?.toISOString() ?? null
  }));
}

export async function listObjects(client, { bucket, prefix, continuationToken, maxKeys }) {
  const response = await client.send(
    new ListObjectsV2Command({
      Bucket: bucket,
      Prefix: prefix || undefined,
      ContinuationToken: continuationToken || undefined,
      MaxKeys: toSafeNumber(maxKeys, 200)
    })
  );

  return {
    bucket,
    prefix: prefix || '',
    nextContinuationToken: response.NextContinuationToken ?? null,
    isTruncated: Boolean(response.IsTruncated),
    objects: (response.Contents ?? []).map(object => ({
      key: object.Key ?? '',
      size: object.Size ?? 0,
      lastModified: object.LastModified?.toISOString() ?? null,
      eTag: object.ETag ?? null,
      storageClass: object.StorageClass ?? null
    }))
  };
}

export function filterObjects(objects, query, mode = 'substring') {
  if (!query) {
    return objects;
  }

  if (mode === 'regex') {
    const regex = new RegExp(query, 'i');
    return objects.filter(object => regex.test(object.key));
  }

  const needle = query.toLowerCase();
  return objects.filter(object => object.key.toLowerCase().includes(needle));
}

export async function searchObjects(client, { bucket, prefix, query, mode, maxResults, pageSize }) {
  const results = [];
  let continuationToken;
  let scanned = 0;

  do {
    const page = await listObjects(client, {
      bucket,
      prefix,
      continuationToken,
      maxKeys: pageSize
    });

    continuationToken = page.nextContinuationToken;
    scanned += page.objects.length;

    for (const object of filterObjects(page.objects, query, mode)) {
      results.push(object);
      if (results.length >= maxResults) {
        return { bucket, prefix: prefix || '', query, mode, scanned, results, truncated: true };
      }
    }
  } while (continuationToken);

  return { bucket, prefix: prefix || '', query, mode, scanned, results, truncated: false };
}

export async function headObject(client, { bucket, key }) {
  const response = await client.send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
  return {
    bucket,
    key,
    size: response.ContentLength ?? 0,
    contentType: response.ContentType ?? null,
    lastModified: response.LastModified?.toISOString() ?? null,
    eTag: response.ETag ?? null,
    metadata: response.Metadata ?? {}
  };
}

export async function readObjectText(client, { bucket, key, maxBytes }) {
  const response = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
  const chunks = [];
  let seen = 0;

  for await (const chunk of response.Body) {
    const buffer = Buffer.from(chunk);
    const remaining = maxBytes - seen;
    if (remaining <= 0) {
      break;
    }
    const slice = buffer.subarray(0, remaining);
    chunks.push(slice);
    seen += slice.length;
    if (slice.length < buffer.length) {
      break;
    }
  }

  const text = Buffer.concat(chunks).toString('utf8');
  return {
    bucket,
    key,
    bytesRead: seen,
    truncated: seen >= maxBytes,
    contentType: response.ContentType ?? null,
    text
  };
}
