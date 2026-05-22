import { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda"
import { GetCommand, UpdateCommand, PutCommand, QueryCommand } from "@aws-sdk/lib-dynamodb"
import { dynamo } from "../lib/dynamodb";
import { badRequest, internalError, ok, unauthorized, notFound, forbidden, create } from "../lib/response"
import { Product } from "../types/product";
import { v4 as uuidv4 } from  "uuid";
import { withCors } from "../common/cors";
import { handler } from "./listProductsBySeller";

const PRODUCTS_TABLE = process.env.PRODUCTS_TABLE!;

async function handlerUpdate(event: APIGatewayProxyEvent) : Promise <APIGatewayProxyResult> {
    try {
        //Conseguir el producto a actualizar
        const productId = event.pathParameters?.id;
        if(!productId){
            return notFound("Not Found")
        }
        const callerId = event.requestContext.authorizer?.userId;
        const existing = await dynamo.send(
            new GetCommand({TableName: PRODUCTS_TABLE, Key: {productId}})
        )
        if(!existing.Item){
            return notFound("Not Found");
        }

        if(existing.Item.sellerId !== callerId){
            return forbidden("Forbidden")
        }

        const body = JSON.parse(event.body ?? "{}");
        const { name, description, price, stock } = body;

        if(!name || !description || !price || !stock){
            return badRequest("Se requieren todos los elementos para crear un producto.");
        }

        if(typeof price !== "number" || price < 0){
            return badRequest("El precio tiene que ser un numero y mayor a 0");
        }

        if(typeof stock !== "number" || stock <0 || !Number.isInteger(stock)){
            return badRequest("El stock debe ser entero y mayor a 0");
        }

        const now = new Date().toISOString();
        const updates: string[] = ["updatedAt = :updatedAt"];
        const expressionAttributeValue: Record<string,unknown> = { ":updatedAt": now }
        const expressionAttributeNames: Record<string,string> = {};
       
        if(name){
            updates.push("#name = :name");
            expressionAttributeNames["#name"] = "name";
            expressionAttributeValue[":name"] = name;
        }
        if(description){
            updates.push("description = :description");
            expressionAttributeValue[":description"] = description;
        }
        if(price !== undefined){
            updates.push("price = :price");
            expressionAttributeValue[":price"] = price;
        }
        if(stock !== undefined){
            updates.push("stock = :stock");
            expressionAttributeValue[":stock"] = stock;
        }

        await dynamo.send(
            new UpdateCommand({
                TableName: PRODUCTS_TABLE,
                Key: { productId },
                UpdateExpression: `SET ${updates.join(", ")}`,
                ExpressionAttributeValues: expressionAttributeValue,
                ...(Object.keys(expressionAttributeNames).length > 0 && {
                    ExpressionAttributeNames: expressionAttributeNames
                })
            })
        )
        return ok({ message: "Producto actualizado exitosamente" });
    } catch (error) {
        console.error("error en getuser", error);
        return internalError("Internal Server Error")
    }
}

export const updateProduct = withCors(handlerUpdate)